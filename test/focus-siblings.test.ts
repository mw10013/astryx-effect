import path from "node:path";

import { afterAll, assert, beforeAll, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { type Browser, chromium } from "playwright";
import {
  build,
  type InlineConfig,
  type PluginOption,
  preview,
  type PreviewServer,
} from "vite";

declare global {
  interface Window {
    portNames: (isPhone: boolean) => readonly string[];
    lostFocus: (name: string) => Promise<readonly string[]>;
  }
}

const PAGES = 4;
const UNTHROTTLED_FRAMES = [
  "--disable-frame-rate-limit",
  "--disable-gpu-vsync",
];
const VIEWPORTS = [
  { isPhone: false, viewport: { width: 1280, height: 800 } },
  { isPhone: true, viewport: { width: 500, height: 800 } },
];

describe("A port's control beside siblings that come and go", () => {
  let server: PreviewServer;
  let browser: Browser;

  beforeAll(async () => {
    // Built, not served from source: the kit's dev build takes twice as long.
    const config: InlineConfig = {
      configFile: false,
      root: path.join(import.meta.dirname, "focus-siblings-client"),
      logLevel: "silent",
      build: {
        outDir: path.join(
          import.meta.dirname,
          "../node_modules/.vite/focus-siblings",
        ),
        emptyOutDir: true,
      },
      preview: { port: 0, host: "127.0.0.1" },
      plugins: [stylex.vite({ classNamePrefix: "app" }) as PluginOption],
    };
    await build(config);
    server = await preview(config);
    browser = await chromium.launch({
      args: UNTHROTTLED_FRAMES,
    });
  }, 60_000);

  afterAll(async () => {
    await browser.close();
    await server.close();
  });

  it.each(VIEWPORTS)(
    "keeps focus, phone width: $isPhone",
    async ({ isPhone, viewport }) => {
      const open = async () => {
        const page = await browser.newPage({ viewport });
        await page.goto(server.resolvedUrls?.local[0] ?? "");
        await page.locator("#scene").waitFor();
        return page;
      };
      const first = await open();
      const names = await first.evaluate(
        (phone) => window.portNames(phone),
        isPhone,
      );
      const rest = Array.from(
        { length: Math.min(PAGES, names.length) - 1 },
        open,
      );
      const queue = names.values();
      const lost: Record<string, readonly string[]> = {};
      await Promise.all(
        [first, ...(await Promise.all(rest))].map(async (page) => {
          for (const name of queue) {
            const changes = await page.evaluate(
              (port) => window.lostFocus(port),
              name,
            );
            if (changes.length > 0) lost[name] = changes;
          }
        }),
      );
      assert.isAbove(names.length, 0);
      assert.deepStrictEqual(lost, {});
    },
    180_000,
  );
});
