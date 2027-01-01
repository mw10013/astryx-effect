import { beforeAll, inject } from "@effect/vitest";
import {
  type Browser,
  type BrowserContextOptions,
  type BrowserType,
  chromium,
} from "playwright";
import { preview, type PreviewServer } from "vite";

export const clientPages = (name: string, engine: BrowserType = chromium) => {
  let server: PreviewServer;
  let browser: Browser;

  beforeAll(async () => {
    const shared = inject("pagesDir");
    const own =
      shared === null
        ? await (await import("./pages.ts")).buildPages(name)
        : null;
    const outDir = shared ?? own?.outDir ?? "";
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
      await own?.remove();
    };
  }, 60_000);

  return (options: BrowserContextOptions = {}) =>
    browser.newPage({
      baseURL: server.resolvedUrls?.local[0] ?? "",
      ...options,
    });
};
