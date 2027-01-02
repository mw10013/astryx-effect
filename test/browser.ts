import { readFile } from "node:fs/promises";
import path from "node:path";

import { beforeAll, inject, vi } from "@effect/vitest";
import {
  type Browser,
  type BrowserContextOptions,
  type BrowserType,
  chromium,
} from "playwright";
import { preview, type PreviewServer } from "vite";

import { PAGE_INPUTS, recordInputs } from "./inputs.ts";

/** How many tests of an overlapping file run at once. */
const TESTS_AT_ONCE = 5;

/**
 * Runs the calling file's tests at once, for a slow file whose tests mostly
 * wait. Each needs a page of its own and may share only what it reads, so one
 * test at most may use the clipboard. Five pages at once slow each other down:
 * a test whose result hangs on how fast it moves the pointer fails here.
 */
export const overlapTests = () => {
  vi.setConfig({
    // Vitest reads `concurrent` here too, which its type leaves out.
    sequence: { concurrent: true },
    maxConcurrency: TESTS_AT_ONCE,
  } as Parameters<typeof vi.setConfig>[0]);
};

/** Opens the pages of `test/<name>-client`, a fresh one for each call. */
export const clientPages = (name: string, engine: BrowserType = chromium) => {
  let server: PreviewServer;
  let browser: Browser;

  beforeAll(async () => {
    const shared = inject("pagesDir");
    const { outDir, remove } =
      shared === null
        ? await (await import("./pages.ts")).buildPages(name)
        : { outDir: shared, remove: undefined };
    const inputs = JSON.parse(
      await readFile(path.join(outDir, PAGE_INPUTS), "utf8"),
    ) as Readonly<Record<string, readonly string[]>>;
    const files = inputs[`${name}-client`];
    if (files === undefined) throw new Error(`no page in ${name}-client`);
    recordInputs(files);
    [browser, server] = await Promise.all([
      engine.launch(),
      preview({
        configFile: false,
        root: import.meta.dirname,
        logLevel: "silent",
        build: { outDir },
        preview: { port: 0, host: "127.0.0.1" },
        plugins: [
          {
            name: "test-page-at-root",
            configurePreviewServer: ({ middlewares }) => {
              middlewares.use((req, _res, next) => {
                req.url = req.url?.replace(
                  /^\/(?=$|\?|[^/]+\.html)/u,
                  `/${name}-client/`,
                );
                next();
              });
            },
          },
        ],
      }),
    ]);
    return async () => {
      await browser.close();
      await server.close();
      await remove?.();
    };
  }, 60_000);

  return (options: BrowserContextOptions = {}) =>
    browser.newPage({
      baseURL: server.resolvedUrls?.local[0] ?? "",
      ...options,
    });
};
