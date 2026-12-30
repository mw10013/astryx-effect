import path from "node:path";

import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { build, createServer, preview } from "vite";

export class ParityServerError extends Schema.TaggedError<ParityServerError>()(
  "ParityServerError",
  { cause: Schema.Defect() },
) {
  override get message() {
    return `the parity server did not start: ${String(this.cause)}`;
  }
}

const PARITY = path.join(import.meta.dirname, "../../parity");
const CONFIG = path.join(PARITY, "vite.config.ts");

const baseUrl = (urls: { readonly local: readonly string[] } | null) => {
  const base = urls?.local[0];
  return base === undefined
    ? new ParityServerError({ cause: "it has no URL" })
    : Effect.succeed(base);
};

/** A Vite dev server on parity/vite.config.ts for the scope's life, and its base URL. */
export const parityServer = Effect.acquireRelease(
  Effect.tryPromise({
    try: () =>
      createServer({
        configFile: CONFIG,
        server: { port: 0 },
        // A cache left by an older tree lacks the deps a new case imports, so
        // Vite would optimize them mid-run and answer the page's requests for
        // the replaced chunks with 504 Outdated Optimize Dep. Optimizing from
        // scratch scans every page before the first request.
        optimizeDeps: { force: true },
        logLevel: "warn",
      }),
    catch: (cause) => new ParityServerError({ cause }),
  }),
  (server) => Effect.promise(() => server.close()),
).pipe(
  Effect.tap((server) =>
    Effect.tryPromise({
      try: () => server.listen(),
      catch: (cause) => new ParityServerError({ cause }),
    }),
  ),
  Effect.flatMap((server) => baseUrl(server.resolvedUrls)),
);

/**
 * Each module the build read, by its file path, and the files it imports,
 * statically or dynamically, before tree shaking drops any.
 */
export type ModuleGraph = ReadonlyMap<string, readonly string[]>;

/** A module id less its query, which an HTML page's inline script carries. */
const fileOf = (id: string) => id.split("?")[0] ?? id;

/**
 * The parity pages built into `outDir` and served from there for the scope's
 * life, their base URL, and the module graph the build read. A built page
 * loads a few bundles where the dev server answers a request per module, so
 * many pages can load at once.
 */
export const parityBuild = (outDir: string) =>
  Effect.acquireRelease(
    Effect.tryPromise({
      try: async () => {
        const graph = new Map<string, string[]>();
        await build({
          configFile: CONFIG,
          logLevel: "error",
          plugins: [
            {
              name: "parity-module-graph",
              buildEnd() {
                for (const id of this.getModuleIds()) {
                  const info = this.getModuleInfo(id);
                  if (info === null) continue;
                  const imports = [
                    ...info.importedIds,
                    ...info.dynamicallyImportedIds,
                  ].map(fileOf);
                  graph.set(fileOf(id), [
                    ...(graph.get(fileOf(id)) ?? []),
                    ...imports,
                  ]);
                }
              },
            },
          ],
          build: {
            outDir,
            emptyOutDir: true,
            minify: false,
            cssCodeSplit: false,
            reportCompressedSize: false,
            rolldownOptions: {
              input: Object.fromEntries(
                ["astryx", "effect"].map((page) => [
                  page,
                  path.join(PARITY, `${page}.html`),
                ]),
              ),
            },
          },
        });
        const server = await preview({
          configFile: CONFIG,
          logLevel: "error",
          build: { outDir },
          preview: {
            port: 0,
            host: "127.0.0.1",
            // Vite's `no-cache` has every load ask again for each chunk, and
            // each case loads its own page. The build stays as it is while
            // this server lives.
            headers: { "Cache-Control": "max-age=3600" },
          },
        });
        return { server, graph };
      },
      catch: (cause) => new ParityServerError({ cause }),
    }),
    ({ server }) => Effect.promise(() => server.close()),
  ).pipe(
    Effect.flatMap(({ server, graph }) =>
      Effect.map(baseUrl(server.resolvedUrls), (base) => ({ base, graph })),
    ),
  );
