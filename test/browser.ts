import path from "node:path";

import { beforeAll } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import {
  type Browser,
  type BrowserContextOptions,
  type BrowserType,
  chromium,
} from "playwright";
import { createServer, type ViteDevServer } from "vite";

export const clientPages = (name: string, engine: BrowserType = chromium) => {
  let server: ViteDevServer;
  let browser: Browser;

  beforeAll(async () => {
    browser = await engine.launch();
    server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, `${name}-client`),
      cacheDir: path.join(import.meta.dirname, `../node_modules/.vite/${name}`),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    await server.listen();
    return async () => {
      await browser.close();
      await server.close();
    };
  }, 60_000);

  return (options: BrowserContextOptions = {}) =>
    browser.newPage({
      baseURL: server.resolvedUrls?.local[0] ?? "",
      ...options,
    });
};
