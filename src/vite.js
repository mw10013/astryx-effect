/**
 * The Vite plugins an app that uses these components needs, from
 * `astryxEffect()`.
 *
 * It is JavaScript because Vite loads its config in Node, and Node strips no
 * types from a file inside `node_modules`.
 *
 * @module
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import stylex from "@stylexjs/unplugin";

const EFFECT_IMPORT = /from "(?<specifier>effect\/[^"]+)"/gu;

const CLIENT = "virtual:astryx-effect/client";
const RESOLVED_CLIENT = `\0${CLIENT}`;

/**
 * What `@astryxdesign/core/CodeBlock` loads beside `tokenize`, resolved from
 * Astryx, whose peers they are: an app that renders no React of its own
 * can't resolve them from its root.
 */
const REACT = ["react", "react/jsx-runtime", "react-dom"].map(
  (id) => `astryx-effect > @astryxdesign/core > ${id}`,
);

/** `DevToolsVite.plugin`'s name. */
const DEVTOOLS = "effect-ui-devtools";

/** @returns {ReadonlyArray<string>} Each `effect/*` module a component file imports. */
export const effectImports = () => {
  /** @type {Set<string>} */
  const found = new Set();
  for (const file of readdirSync(import.meta.dirname)) {
    if (!file.endsWith(".ts") || file.endsWith(".test.ts")) continue;
    if (file.endsWith(".d.ts")) continue;
    const source = readFileSync(path.join(import.meta.dirname, file), "utf8");
    for (const match of source.matchAll(EFFECT_IMPORT)) {
      const specifier = match.groups?.specifier;
      if (specifier !== undefined) found.add(specifier);
    }
  }
  return [...found].toSorted((a, b) => a.localeCompare(b));
};

/** Where StyleX serves its stylesheet in dev. */
const DEV_CSS = "/virtual:stylex.css";

/**
 * What `@stylexjs/unplugin` keeps on its plugin beside Vite's hooks.
 *
 * @typedef {{
 *   readonly configureServer?: (this: unknown, server: import("vite").ViteDevServer) => unknown;
 *   readonly __stylexCollectCss?: () => string;
 *   readonly __stylexGetSharedStore?: () => { readonly version: number };
 * }} StylexInternals
 */

/**
 * Builds the stylesheet without stack traces. StyleX's media query parser
 * creates an `Error` for each alternative that fails to match, and
 * `@babel/core` raises `Error.stackTraceLimit` to 50 for the whole process,
 * so capturing those stacks is nearly all of a rebuild's time. If it throws,
 * it runs again with the limit restored, so the error has its stack.
 *
 * @param {() => string} collect
 */
const rebuild = (collect) => {
  const limit = Error.stackTraceLimit;
  Error.stackTraceLimit = 0;
  try {
    return collect() || "";
  } catch {
    Error.stackTraceLimit = limit;
    return collect() || "";
  } finally {
    Error.stackTraceLimit = limit;
  }
};

/**
 * Serves StyleX's dev stylesheet, rebuilt only when its rules change.
 * StyleX's own middleware rebuilds it from every rule on each request, which
 * takes over half a second in a dev server. Its rule store's `version` moves
 * with each transform that adds or drops rules, and is what StyleX itself
 * watches to tell the browser to fetch the stylesheet again.
 *
 * @param {StylexInternals} plugin
 * @returns {import("vite").Connect.NextHandleFunction}
 */
const cachedStylesheet = (plugin) => {
  const { __stylexGetSharedStore: shared, __stylexCollectCss: collect } =
    plugin;
  const store = shared?.();
  /** @type {number | undefined} */
  let version;
  let css = "";
  return (req, res, next) => {
    if (
      req.url?.startsWith(DEV_CSS) !== true ||
      store === undefined ||
      collect === undefined
    ) {
      next();
      return;
    }
    if (store.version !== version) {
      const current = store.version;
      css = rebuild(collect);
      version = current;
    }
    res.statusCode = 200;
    res.setHeader("Content-Type", "text/css");
    res.setHeader("Cache-Control", "no-store");
    res.end(css);
  };
};

/**
 * StyleX, set as the components were built. In a build it writes its rules
 * only into the client's stylesheet: a server environment compiles the
 * components too, and StyleX would add every rule to its CSS.
 *
 * @returns {import("vite").Plugin}
 */
const stylexPlugin = () => {
  const plugin = /** @type {import("vite").Plugin} */ (
    stylex.vite({
      // Debug keys (`color-k<hash>`) differ from the keys Astryx was built
      // with, so `stylex.props` would keep a port's rule beside the Astryx
      // rule that should replace it, and the `app` layer would win.
      debug: false,
      // astryx.css names its classes x<hash>; app classes that share a name
      // would duplicate Astryx's rules outside its layers.
      classNamePrefix: "app",
      // Nests app rules in `@layer app.priorityN`, which the app's stylesheet
      // orders below `astryx-theme`.
      useCSSLayers: { prefix: "app" },
    })
  );
  /**
   * @param {unknown} hook
   * @returns {(this: { readonly environment: { readonly name: string } }, ...args: unknown[]) => void | Promise<void>}
   */
  const inClient = (hook) =>
    function (...args) {
      if (this.environment.name !== "client" || typeof hook !== "function")
        return undefined;
      // StyleX's hooks are plain functions.
      return /** @type {void | Promise<void>} */ (hook.apply(this, args));
    };
  const internals = /** @type {StylexInternals} */ (plugin);
  return {
    ...plugin,
    // Ahead of StyleX's own middleware, which then never sees the request.
    configureServer(server) {
      server.middlewares.use(cachedStylesheet(internals));
      return /** @type {void | Promise<void>} */ (
        internals.configureServer?.call(this, server)
      );
    },
    // StyleX renames the stylesheet it writes into. After Vite's `css-post`,
    // which looks a CSS entry's file up by the name it had before.
    generateBundle: {
      order: "post",
      handler: inClient(plugin.generateBundle),
    },
    writeBundle: inClient(plugin.writeBundle),
  };
};

/**
 * @param {string} script
 * @param {ReadonlyArray<string>} styles
 * @param {string} head
 */
const moduleOf = (script, styles, head) =>
  [
    `export const script = ${JSON.stringify(script)};`,
    `export const styles = ${JSON.stringify(styles)};`,
    `export const head = ${JSON.stringify(head)};`,
    "",
  ].join("\n");

/**
 * Builds the client before the server and hands the server its files as
 * `virtual:astryx-effect/client`.
 *
 * @param {{ readonly entry: string; readonly styles: string }} client
 * @returns {import("vite").Plugin}
 */
const clientPlugin = ({ entry, styles }) => {
  /** @type {import("vite").ViteDevServer | undefined} */
  let server;
  /** @type {import("vite").Rollup.OutputBundle | undefined} */
  let built;
  /** @type {Map<string, string>} The head each environment's `virtual:astryx-effect/client` holds. */
  const heads = new Map();

  /**
   * What Vite's HTML transforms add to a page's `<head>`, such as its client
   * and the head tags of StyleX and Effect UI DevTools. The server's own
   * template never passes through them.
   *
   * @param {import("vite").ViteDevServer} dev
   */
  const devHead = async (dev) => {
    const html = await dev.transformIndexHtml(
      "/",
      "<html><head></head><body></body></html>",
    );
    return html.slice(html.indexOf("<head>") + 6, html.indexOf("</head>"));
  };

  /**
   * Reloads each environment whose head is out of date. Effect UI DevTools
   * adds its tag only once it has started its server, when Vite opens its
   * WebSocket, and a Worker host such as Cloudflare's loads the Worker, and
   * with it the head, before that, in its own `configureServer`.
   *
   * @param {import("vite").ViteDevServer} dev
   */
  const refresh = async (dev) => {
    const head = await devHead(dev);
    for (const [name, loaded] of heads) {
      const environment = dev.environments[name];
      const module = environment?.moduleGraph.getModuleById(RESOLVED_CLIENT);
      if (loaded === head || environment === undefined || module === undefined)
        continue;
      environment.moduleGraph.invalidateModule(module);
      environment.hot.send({ type: "full-reload" });
    }
  };

  const builtModule = () => {
    if (built === undefined)
      throw new Error(`${CLIENT} was loaded before the client built`);
    const files = Object.values(built);
    const chunk = files.find(
      (file) =>
        file.type === "chunk" &&
        file.isEntry &&
        file.facadeModuleId?.endsWith(entry) === true,
    );
    if (chunk === undefined)
      throw new Error(`the client has no chunk for ${entry}`);
    return moduleOf(
      `/${chunk.fileName}`,
      files
        .filter(
          (file) => file.type === "asset" && file.fileName.endsWith(".css"),
        )
        .map((file) => `/${file.fileName}`),
      "",
    );
  };

  return {
    name: "astryx-effect:client",
    config: (_config, env) =>
      env.command === "build"
        ? {
            // One plugin instance for every environment, so the server's
            // build reads `built`.
            builder: { sharedPlugins: true },
            environments: {
              client: {
                build: { rolldownOptions: { input: { entry, styles } } },
              },
            },
          }
        : undefined,
    // With no `index.html` to scan, the client would find the entry's
    // dependencies on the first page, re-optimize, and drop the chunks that
    // page loaded.
    configEnvironment: (name) =>
      name === "client" ? { optimizeDeps: { entries: [entry] } } : undefined,
    // Before a Worker host's own, such as Cloudflare's, which loads the
    // Worker, and so `virtual:astryx-effect/client`, in its `configureServer`.
    configureServer: {
      order: "pre",
      handler: (dev) => {
        server = dev;
        // After Vite has opened its WebSocket.
        dev.httpServer?.once("listening", () => {
          refresh(dev).catch(
            /** @param {unknown} error */
            (error) => {
              dev.config.logger.error(
                `${CLIENT} could not refresh its head: ${String(error)}`,
              );
            },
          );
        });
      },
    },
    // Before a Worker host's own `buildApp` (Alchemy's, Cloudflare's), which
    // builds the server, whose render reads `built`, and then skips the
    // client it finds built.
    buildApp: {
      order: "pre",
      handler: async (builder) => {
        const client = builder.environments.client;
        if (client !== undefined && !client.isBuilt)
          await builder.build(client);
      },
    },
    // A module only the server loads never reaches the browser's HMR, so its
    // edit reloads the page.
    hotUpdate({ file, modules, server: dev }) {
      const { client } = dev.environments;
      if (
        this.environment.name === client.name ||
        modules.length === 0 ||
        client.moduleGraph.getModulesByFile(file) !== undefined
      )
        return;
      client.hot.send({ type: "full-reload" });
    },
    resolveId: (id) => (id === CLIENT ? RESOLVED_CLIENT : undefined),
    async load(id) {
      if (id !== RESOLVED_CLIENT) return undefined;
      if (this.environment.config.command === "build") return builtModule();
      if (server === undefined)
        throw new Error(`${CLIENT} was loaded before the dev server started`);
      const head = await devHead(server);
      heads.set(this.environment.name, head);
      return moduleOf(`/${entry}`, [`/${styles}`], head);
    },
    generateBundle: {
      // After StyleX has written its rules into the stylesheet.
      order: "post",
      handler(_options, bundle) {
        if (this.environment.name === "client") built = { ...bundle };
      },
    },
  };
};

/**
 * @param {{ readonly client?: { readonly entry: string; readonly styles: string } }} [options]
 * @returns {import("vite").Plugin[]}
 */
export const astryxEffect = ({ client } = {}) => [
  stylexPlugin(),
  {
    // Every environment, a Worker's dev render included, whatever its name:
    // the top-level `optimizeDeps` reaches the browser alone, and
    // `ssr.optimizeDeps` the `ssr` environment alone.
    //
    // This package stays out of dependency optimization, so StyleX compiles
    // the components; StyleX excludes it only in `client` and `ssr`. Vite
    // never optimizes an import made from inside `node_modules`, so the
    // components' `effect/*` imports would load raw beside the app's
    // optimized `effect`: two Effects. Astryx exports CodeBlock's `tokenize`
    // only beside its React CodeBlock, and React is CommonJS, which a
    // Worker's runner can't load raw; a build drops it.
    name: "astryx-effect",
    configEnvironment: () => ({
      optimizeDeps: {
        exclude: ["astryx-effect"],
        include: [...effectImports(), ...REACT],
      },
    }),
    // Effect UI DevTools adds its overlay to the page's head, where neither
    // an `index.html` scan nor the client's entry finds it, so the client
    // would find `@effect/ui-devtools` on the first page, re-optimize and
    // reload it. Read once the plugins are resolved; dependency optimization
    // starts after.
    configResolved: (config) => {
      if (config.plugins.some(({ name }) => name === DEVTOOLS))
        config.environments.client?.optimizeDeps.include?.push(
          "@effect/ui-devtools",
        );
    },
  },
  ...(client === undefined ? [] : [clientPlugin(client)]),
];
