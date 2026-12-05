import path from "node:path";

import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { createServer } from "vite";

export class ParityServerError extends Schema.TaggedError<ParityServerError>()(
  "ParityServerError",
  { cause: Schema.Defect() },
) {
  override get message() {
    return `the parity server did not start: ${String(this.cause)}`;
  }
}

/** A Vite server on parity/vite.config.ts for the scope's life, and its base URL. */
export const parityServer = Effect.acquireRelease(
  Effect.tryPromise({
    try: async () => {
      const server = await createServer({
        configFile: path.join(
          import.meta.dirname,
          "../../parity/vite.config.ts",
        ),
        server: { port: 0 },
        logLevel: "warn",
      });
      await server.listen();
      return server;
    },
    catch: (cause) => new ParityServerError({ cause }),
  }),
  (server) => Effect.promise(() => server.close()),
).pipe(
  Effect.flatMap((server) => {
    const base = server.resolvedUrls?.local[0];
    return base === undefined
      ? new ParityServerError({ cause: "it has no URL" })
      : Effect.succeed(base);
  }),
);
