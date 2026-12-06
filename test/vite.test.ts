import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import {
  createServer,
  type PluginOption,
  type RunnableDevEnvironment,
} from "vite";

import { astryxEffect } from "#astryx-effect/vite.js";

const REPO = path.join(import.meta.dirname, "..");

/**
 * An app with astryx-effect installed in its `node_modules`, as a consumer
 * has it, so StyleX keeps the package out of dependency optimization.
 */
const writeApp = (root: string) => {
  rmSync(root, { recursive: true, force: true });
  const installed = path.join(root, "node_modules/astryx-effect");
  mkdirSync(installed, { recursive: true });
  cpSync(path.join(REPO, "package.json"), path.join(installed, "package.json"));
  cpSync(path.join(REPO, "src"), path.join(installed, "src"), {
    recursive: true,
  });
  writeFileSync(
    path.join(root, "package.json"),
    JSON.stringify({ name: "app", type: "module" }),
  );
  writeFileSync(
    path.join(root, "render.ts"),
    [
      'import * as Effect from "effect/Effect";',
      'import { Dialog } from "astryx-effect/Dialog.ts";',
      "export const loaded = [Effect.succeed, Dialog];",
    ].join("\n"),
  );
};

/**
 * The files of `effect` that the app's server environment runs outside its
 * optimized dependencies, after loading a module that imports `effect` and
 * a component. The environment bundles its dependencies and discovers them,
 * as a Worker's dev render does, so the app's own `effect` import is
 * optimized.
 */
const rawEffectFiles = async (
  name: string,
  plugins: readonly PluginOption[],
) => {
  const root = path.join(REPO, ".cache/vite-environment", name);
  writeApp(root);
  const server = await createServer({
    configFile: false,
    root,
    cacheDir: path.join(root, ".vite"),
    logLevel: "silent",
    server: { middlewareMode: true, ws: false },
    plugins: [
      stylex.vite({ dev: true, externalPackages: ["astryx-effect"] }),
      ...plugins,
    ],
    ssr: { noExternal: true },
    environments: {
      ssr: { optimizeDeps: { noDiscovery: false, entries: ["render.ts"] } },
    },
  });
  try {
    const ssr = server.environments.ssr as RunnableDevEnvironment;
    await ssr.runner.import("/render.ts");
    return [...ssr.moduleGraph.idToModuleMap.keys()].filter(
      (id) => !id.includes("/.vite/") && id.includes("/node_modules/effect/"),
    );
  } finally {
    await server.close();
  }
};

describe("astryxEffect", () => {
  it("runs one Effect in a server environment", async () => {
    assert.deepStrictEqual(await rawEffectFiles("with", [astryxEffect()]), []);
  }, 120_000);

  it("runs two Effects in a server environment without it", async () => {
    const raw = await rawEffectFiles("without", []);
    assert.isTrue(
      raw.some((id) => id.includes("/effect/dist/ui/kit/Dialog.js")),
      raw.join("\n"),
    );
  }, 120_000);
});
