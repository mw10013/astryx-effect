import { globSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import stylex from "@stylexjs/unplugin";
import { build, type Plugin } from "vite";
import type { TestProject } from "vite-plus/test/node";

import { moduleGraph, reachable } from "#scripts/lib/module-graph.ts";

import { PAGE_INPUTS } from "./inputs.ts";

declare module "vitest" {
  interface ProvidedContext {
    /** Where every `test/*-client` page is built, or null when none is. */
    readonly pagesDir: string | null;
  }
}

/**
 * StyleX's rules in one stylesheet, linked last as its dev server orders it.
 * By default StyleX would append them to whichever CSS file it finds first,
 * which not every page loads.
 */
const stylexPlugins = (): Plugin[] => {
  const {
    generateBundle: _generateBundle,
    writeBundle: _writeBundle,
    __stylexCollectCss: collect,
    ...plugin
  } = stylex.vite({ dev: true, classNamePrefix: "app" }) as Plugin & {
    readonly __stylexCollectCss: () => string;
  };
  return [
    plugin,
    {
      name: "test-pages-stylesheet",
      transformIndexHtml: {
        order: "post",
        handler: () => [
          {
            tag: "link",
            attrs: { rel: "stylesheet", href: "/stylex.css" },
            injectTo: "head",
          },
        ],
      },
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "stylex.css",
          source: collect(),
        });
      },
    },
  ];
};

/** Builds the pages of each `test/<name>-client`, and returns their folder. */
export const buildPages = async (name: string) => {
  const outDir = await mkdtemp(path.join(tmpdir(), "astryx-effect-pages-"));
  const remove = () => rm(outDir, { recursive: true, force: true });
  const { graph, plugin } = moduleGraph();
  const pages = globSync(`${name}-client/*.html`, {
    cwd: import.meta.dirname,
  });
  try {
    await build({
      configFile: false,
      root: import.meta.dirname,
      mode: "development",
      logLevel: "error",
      plugins: [stylexPlugins(), plugin],
      // A build would read `process.env` as `{}`, where a browser throws.
      environments: { client: { keepProcessEnv: true } },
      define: { "process.env.NODE_ENV": JSON.stringify("test") },
      build: {
        outDir,
        minify: false,
        modulePreload: false,
        reportCompressedSize: false,
        target: "esnext",
        rolldownOptions: {
          input: pages.map((file) => path.join(import.meta.dirname, file)),
        },
      },
    });
    const inputs = Object.fromEntries(
      [...Map.groupBy(pages, (file) => path.dirname(file))].map(
        ([folder, files]) => [
          folder,
          [
            ...reachable(
              graph,
              files.map((file) => path.join(import.meta.dirname, file)),
            ),
          ],
        ],
      ),
    );
    await writeFile(path.join(outDir, PAGE_INPUTS), JSON.stringify(inputs));
  } catch (error) {
    await remove();
    throw error;
  }
  return { outDir, remove };
};

/** Building every page costs about what building this many on their own does. */
const FEW_FILES = 8;

/**
 * A run of the whole suite, or of many files, compiles every page once, here.
 * A run of a few files or a watching one skips this, and each file builds the
 * page it opens.
 */
export default async ({ vitest, provide }: TestProject) => {
  // Vitest marks the run's file filters internal. Were they to go, a filtered
  // run would only build more pages than it opens.
  const { filenamePattern } = vitest as { filenamePattern?: string[] };
  const isManyFiles =
    !vitest.config.watch &&
    (filenamePattern === undefined || filenamePattern.length > FEW_FILES);
  const pages = isManyFiles ? await buildPages("*") : null;
  provide("pagesDir", pages?.outDir ?? null);
  return pages?.remove;
};
