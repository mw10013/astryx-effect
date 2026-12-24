import path from "node:path";

import { afterAll, assert, beforeAll, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { type Browser, chromium } from "playwright";
import { build, type PluginOption, preview, type PreviewServer } from "vite";

const CLIENT = path.join(import.meta.dirname, "number-input-client");
const OUT = path.join(
  import.meta.dirname,
  "../node_modules/.vite/number-input/dist",
);

let server: PreviewServer;
let browser: Browser;

beforeAll(async () => {
  await build({
    configFile: false,
    root: CLIENT,
    logLevel: "silent",
    build: { outDir: OUT, emptyOutDir: true, minify: false, target: "esnext" },
    plugins: [
      stylex.vite({ dev: false, classNamePrefix: "app" }) as PluginOption,
    ],
  });
  server = await preview({
    configFile: false,
    root: CLIENT,
    logLevel: "silent",
    build: { outDir: OUT },
    preview: { port: 0, host: "127.0.0.1" },
  });
  browser = await chromium.launch();
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

describe("NumberInput in a form", () => {
  it("shows the number Enter posts when the typed one is past the limit", async () => {
    const page = await browser.newPage();
    await page.goto(server.resolvedUrls?.local[0] ?? "");
    const seats = page.getByRole("textbox", { name: "Seats" });
    await seats.selectText();
    await page.keyboard.type("90");
    await page.keyboard.press("Enter");
    const posted = page.getByRole("status").filter({ hasText: /./u });
    assert.deepStrictEqual(
      {
        posts: await posted.textContent({ timeout: 5000 }),
        shows: await seats.inputValue(),
        isFocused: await seats.evaluate((e) => e === document.activeElement),
      },
      { posts: "50", shows: "50", isFocused: true },
    );
  });
});
