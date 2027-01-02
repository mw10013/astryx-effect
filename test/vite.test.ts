import {
  cpSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { assert, beforeAll, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import {
  createBuilder,
  createLogger,
  createRunnableDevEnvironment,
  createServer,
  type PluginOption,
  type RunnableDevEnvironment,
} from "vite";

import { astryxEffect } from "#astryx-effect/vite.js";

import { recordFolders } from "./inputs.ts";

const REPO = path.join(import.meta.dirname, "..");

/**
 * An app with astryx-effect installed in its `node_modules`, as a consumer
 * has it, so StyleX finds the package and keeps it out of dependency
 * optimization.
 */
const writeApp = (name: string, files: Record<string, string>) => {
  const root = path.join(REPO, ".cache/vite", name);
  rmSync(root, { recursive: true, force: true });
  const installed = path.join(root, "node_modules/astryx-effect");
  mkdirSync(installed, { recursive: true });
  cpSync(path.join(REPO, "package.json"), path.join(installed, "package.json"));
  cpSync(path.join(REPO, "src"), path.join(installed, "src"), {
    recursive: true,
  });
  writeFileSync(
    path.join(root, "package.json"),
    JSON.stringify({
      name: "app",
      type: "module",
      dependencies: { "astryx-effect": "*" },
    }),
  );
  for (const [file, source] of Object.entries(files))
    writeFileSync(path.join(root, file), source);
  return root;
};

/**
 * An app outside this repo that installs astryx-effect and `effect` alone, as
 * pnpm lays them out: React is a peer of `@astryxdesign/core`, so it resolves
 * from Astryx and not from the app's root.
 */
const writeAppWithoutReact = (name: string, files: Record<string, string>) => {
  const root = path.join(tmpdir(), "astryx-effect-vite", name);
  rmSync(root, { recursive: true, force: true });
  const installed = path.join(root, "node_modules/astryx-effect");
  mkdirSync(installed, { recursive: true });
  cpSync(path.join(REPO, "package.json"), path.join(installed, "package.json"));
  cpSync(path.join(REPO, "src"), path.join(installed, "src"), {
    recursive: true,
  });
  const link = (from: string, to: string) => {
    mkdirSync(path.dirname(to), { recursive: true });
    symlinkSync(realpathSync(path.join(REPO, "node_modules", from)), to);
  };
  for (const dependency of [
    "@astryxdesign/core",
    "@stylexjs/stylex",
    "d3-array",
    "d3-shape",
    "effect",
  ])
    link(dependency, path.join(installed, "node_modules", dependency));
  link("effect", path.join(root, "node_modules/effect"));
  writeFileSync(
    path.join(root, "package.json"),
    JSON.stringify({
      name: "app",
      type: "module",
      dependencies: { "astryx-effect": "*", effect: "*" },
    }),
  );
  for (const [file, source] of Object.entries(files))
    writeFileSync(path.join(root, file), source);
  return root;
};

/** StyleX reads the app's `package.json` from the working directory. */
const pluginsIn = <A>(root: string, make: () => A): A => {
  const cwd = process.cwd();
  process.chdir(root);
  try {
    return make();
  } finally {
    process.chdir(cwd);
  }
};

const RENDER = [
  'import * as Effect from "effect/Effect";',
  'import { Dialog } from "astryx-effect/Dialog.ts";',
  "export const loaded = [Effect.succeed, Dialog];",
].join("\n");

/**
 * The files of `effect` that the app's server environment runs outside its
 * optimized dependencies, after loading a module that imports `effect` and
 * a component. The environment bundles its dependencies and discovers them,
 * as a Worker's dev render does, so the app's own `effect` import is
 * optimized.
 */
const rawEffectFiles = async (
  name: string,
  plugins: () => PluginOption[],
  environment = "ssr",
  render = RENDER,
) => {
  const root = writeApp(name, { "render.ts": render });
  const server = await createServer({
    configFile: false,
    root,
    cacheDir: path.join(root, ".vite"),
    logLevel: "silent",
    server: { middlewareMode: true, ws: false },
    plugins: pluginsIn(root, plugins),
    environments: {
      [environment]: {
        consumer: "server",
        resolve: { noExternal: true },
        optimizeDeps: { noDiscovery: false, entries: ["render.ts"] },
        dev: {
          createEnvironment: (environmentName, config) =>
            createRunnableDevEnvironment(environmentName, config),
        },
      },
    },
  });
  try {
    // oxlint-disable-next-line typescript/no-unsafe-class-instance-assignment -- Vite types environments as DevEnvironment; this one is runnable
    const render = server.environments[environment] as RunnableDevEnvironment;
    await render.runner.import("/render.ts");
    return [...render.moduleGraph.idToModuleMap.keys()].filter(
      (id) => !id.includes("/.vite/") && id.includes("/node_modules/effect/"),
    );
  } finally {
    await server.close();
  }
};

/** An app whose server renders its own page and loads `client.ts`. */
const CLIENT_APP = {
  "client.ts": [
    'import { Button } from "astryx-effect/Button.ts";',
    "console.log(Button);",
  ].join("\n"),
  "styles.css": "@layer reset, astryx-base, app, astryx-theme;\n",
  "server.ts": [
    'import { Button } from "astryx-effect/Button.ts";',
    'import { head, script, styles } from "virtual:astryx-effect/client";',
    // As red-threads' Worker links its stylesheet before this plugin.
    'import own from "./styles.css?url";',
    "export const page = { head, script, styles, Button, own };",
  ].join("\n"),
};

/**
 * The part of a Worker host's `buildApp` that Alchemy's and Cloudflare's
 * share: build the Worker's environment, then the client unless it is built.
 */
const workerHost: PluginOption = {
  name: "worker-host",
  buildApp: {
    order: "post",
    handler: async (builder) => {
      const { client, server } = builder.environments;
      for (const environment of [server, client])
        if (environment !== undefined && !environment.isBuilt)
          await builder.build(environment);
    },
  },
};

const filesIn = (dir: string): readonly string[] =>
  readdirSync(dir, { recursive: true, encoding: "utf8" });

describe("astryxEffect", () => {
  beforeAll(() => {
    recordFolders("src");
  });

  it("runs one Effect in a server environment", async () => {
    assert.deepStrictEqual(
      await rawEffectFiles("with", () => astryxEffect()),
      [],
    );
  }, 120_000);

  it("compiles the components in a Worker environment of another name", async () => {
    assert.deepStrictEqual(
      await rawEffectFiles(
        "named",
        () => astryxEffect(),
        "server",
        // Astryx's CodeBlock index loads React, which is CommonJS.
        `${RENDER}\nexport { CodeBlock } from "astryx-effect/CodeBlock.ts";`,
      ),
      [],
    );
  }, 120_000);

  it("loads CodeBlock's React from Astryx in an app without React", async () => {
    const root = writeAppWithoutReact("without-react", {
      "render.ts": 'export { CodeBlock } from "astryx-effect/CodeBlock.ts";',
    });
    const warnings: string[] = [];
    const logger = createLogger("silent");
    logger.warn = (message) => {
      warnings.push(message);
    };
    const server = await createServer({
      configFile: false,
      root,
      cacheDir: path.join(root, ".vite"),
      customLogger: logger,
      server: { middlewareMode: true, ws: false },
      plugins: pluginsIn(root, () => astryxEffect()),
      environments: {
        server: {
          consumer: "server",
          resolve: { noExternal: true },
          optimizeDeps: { noDiscovery: false, entries: ["render.ts"] },
          dev: {
            createEnvironment: (environmentName, config) =>
              createRunnableDevEnvironment(environmentName, config),
          },
        },
      },
    });
    try {
      // oxlint-disable-next-line typescript/no-unsafe-class-instance-assignment -- Vite types environments as DevEnvironment; this one is runnable
      const render = server.environments.server as RunnableDevEnvironment;
      const { CodeBlock } = await render.runner.import<{
        readonly CodeBlock: unknown;
      }>("/render.ts");
      assert.isDefined(CodeBlock);
      assert.deepStrictEqual(warnings, []);
    } finally {
      await server.close();
    }
  }, 120_000);

  it("runs two Effects in a server environment without it", async () => {
    const raw = await rawEffectFiles("without", () => [
      stylex.vite() as PluginOption,
    ]);
    assert.isTrue(
      raw.some((id) => id.includes("/effect/dist/ui/kit/Dialog.js")),
      raw.join("\n"),
    );
  }, 120_000);

  it("hands the server the built client's script and stylesheet", async () => {
    const root = writeApp("client-build", CLIENT_APP);
    const builder = await createBuilder({
      configFile: false,
      root,
      logLevel: "silent",
      plugins: [
        ...pluginsIn(root, () =>
          astryxEffect({
            client: { entry: "client.ts", styles: "styles.css" },
          }),
        ),
        workerHost,
      ],
      environments: {
        client: { build: { outDir: "dist/client" } },
        // Named as the Cloudflare plugin names a Worker's environment.
        server: {
          consumer: "server",
          build: {
            outDir: "dist/server",
            // As Worker hosts set it, so the Worker's imported files are kept.
            emitAssets: true,
            rolldownOptions: { input: "server.ts" },
          },
        },
      },
    });
    await builder.buildApp();

    const client = path.join(root, "dist/client");
    const server = path.join(root, "dist/server");
    const clientFiles = filesIn(client);
    const script = clientFiles.find(
      (file) => file.startsWith("assets/entry-") && file.endsWith(".js"),
    );
    const stylesheet = clientFiles.find((file) => file.endsWith(".css"));
    assert.isDefined(script, clientFiles.join("\n"));
    assert.isDefined(stylesheet, clientFiles.join("\n"));
    // StyleX's rules for the components, in the client's stylesheet alone.
    assert.include(
      readFileSync(path.join(client, stylesheet ?? ""), "utf8"),
      "@layer app.priority",
    );
    const serverFiles = filesIn(server);
    for (const file of serverFiles.filter((name) => name.endsWith(".css")))
      assert.notInclude(
        readFileSync(path.join(server, file), "utf8"),
        "@layer app.priority",
        file,
      );
    const render = serverFiles
      .filter((file) => file.endsWith(".js"))
      .map((file) => readFileSync(path.join(server, file), "utf8"))
      .join("\n");
    assert.include(render, JSON.stringify(`/${script}`));
    assert.include(render, JSON.stringify([`/${stylesheet}`]));
  }, 120_000);

  it("serves the client's sources and Vite's head tags in dev", async () => {
    const root = writeApp("client-dev", CLIENT_APP);
    let rendered: unknown;
    // Listed first, it loads the Worker in its `configureServer`, as the
    // Cloudflare plugin does.
    const workerHost: PluginOption = {
      name: "worker-host",
      configureServer: async (dev) => {
        // oxlint-disable-next-line typescript/no-unsafe-class-instance-assignment -- Vite types environments as DevEnvironment; this one is runnable
        const ssr = dev.environments.ssr as RunnableDevEnvironment;
        rendered = await ssr.runner.import("/server.ts");
      },
    };
    const server = await createServer({
      configFile: false,
      root,
      cacheDir: path.join(root, ".vite"),
      logLevel: "silent",
      server: { middlewareMode: true, ws: false },
      plugins: [
        workerHost,
        ...pluginsIn(root, () =>
          astryxEffect({
            client: { entry: "client.ts", styles: "styles.css" },
          }),
        ),
      ],
    });
    try {
      const { page } = rendered as {
        readonly page: {
          readonly head: string;
          readonly script: string;
          readonly styles: readonly string[];
        };
      };
      assert.strictEqual(page.script, "/client.ts");
      assert.deepStrictEqual(page.styles, ["/styles.css"]);
      assert.include(page.head, '<script type="module" src="/@vite/client">');
      assert.include(page.head, 'href="/virtual:stylex.css"');
    } finally {
      await server.close();
    }
  }, 120_000);

  it("serves StyleX's dev stylesheet again until a rule changes", async () => {
    const rule = (offset: string) =>
      [
        'import * as stylex from "@stylexjs/stylex";',
        `export const styles = stylex.create({ probe: { outlineOffset: "${offset}" } });`,
      ].join("\n");
    const root = writeApp("stylesheet-dev", { "probe.ts": rule("7px") });
    const server = await createServer({
      configFile: false,
      root,
      cacheDir: path.join(root, ".vite"),
      logLevel: "silent",
      server: { port: 0, ws: false, watch: null },
      plugins: pluginsIn(root, () => astryxEffect()),
    });
    try {
      await server.listen();
      const url = new URL("/virtual:stylex.css", server.resolvedUrls?.local[0]);
      const stylesheet = async () => (await fetch(url)).text();
      // A module StyleX has transformed again, as after an edit.
      const transform = async (offset: string) => {
        writeFileSync(path.join(root, "probe.ts"), rule(offset));
        const { client } = server.environments;
        const module = await client.moduleGraph.getModuleByUrl("/probe.ts");
        if (module !== undefined) client.moduleGraph.invalidateModule(module);
        await client.transformRequest("/probe.ts");
      };

      await transform("7px");
      const first = await stylesheet();
      assert.match(first, /outline-offset: ?7px/u);
      // StyleX's rule store, which every instance of its plugin shares. A rule
      // added without a new version stays out of the cached copy.
      const { __stylex_unplugin_store: store } = globalThis as {
        readonly __stylex_unplugin_store?: {
          readonly rulesById: Map<string, unknown>;
        };
      };
      const rules = store?.rulesById.get(path.join(root, "probe.ts"));
      assert.isDefined(rules);
      const unversioned = path.join(root, "unversioned.ts");
      store?.rulesById.set(
        unversioned,
        JSON.parse(JSON.stringify(rules).replaceAll("7px", "8px")),
      );
      try {
        assert.strictEqual(await stylesheet(), first);
      } finally {
        store?.rulesById.delete(unversioned);
      }

      await transform("9px");
      const edited = await stylesheet();
      assert.match(edited, /outline-offset: ?9px/u);
      assert.notMatch(edited, /outline-offset: ?7px/u);
    } finally {
      await server.close();
    }
  }, 120_000);

  it("adds a head tag that a plugin adds once Vite opens its WebSocket", async () => {
    const root = writeApp("client-dev-listen", CLIENT_APP);
    // As Effect UI DevTools does since 4.2.1: it starts its server, and adds
    // its tag, when Vite opens its WebSocket.
    let listening = false;
    const devTools: PluginOption = {
      name: "late-head-tag",
      configureServer: (dev) => {
        const listen = dev.ws.listen.bind(dev.ws);
        dev.ws.listen = () => {
          listen();
          listening = true;
        };
      },
      transformIndexHtml: () =>
        listening
          ? [{ tag: "meta", attrs: { name: "late" }, injectTo: "head" }]
          : [],
    };
    const ssrHost: PluginOption = {
      name: "worker-host",
      configureServer: async (dev) => {
        // oxlint-disable-next-line typescript/no-unsafe-class-instance-assignment -- Vite types environments as DevEnvironment; this one is runnable
        const ssr = dev.environments.ssr as RunnableDevEnvironment;
        await ssr.runner.import("/server.ts");
      },
    };
    const server = await createServer({
      configFile: false,
      root,
      cacheDir: path.join(root, ".vite"),
      logLevel: "silent",
      server: { port: 0, ws: { port: 0 } },
      plugins: [
        devTools,
        ssrHost,
        ...pluginsIn(root, () =>
          astryxEffect({
            client: { entry: "client.ts", styles: "styles.css" },
          }),
        ),
      ],
    });
    try {
      await server.listen();
      // oxlint-disable-next-line typescript/no-unsafe-class-instance-assignment -- Vite types environments as DevEnvironment; this one is runnable
      const ssr = server.environments.ssr as RunnableDevEnvironment;
      const head = async () => {
        const rendered: unknown = await ssr.runner.import("/server.ts");
        return (rendered as { readonly page: { readonly head: string } }).page
          .head;
      };
      const deadline = Date.now() + 10_000;
      while (!(await head()).includes('name="late"') && Date.now() < deadline)
        await new Promise((resolve) => {
          setTimeout(resolve, 50);
        });
      assert.include(await head(), '<meta name="late">');
    } finally {
      await server.close();
    }
  }, 120_000);
});
