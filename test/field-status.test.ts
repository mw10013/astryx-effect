import path from "node:path";

import { assert, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

const FIELDS = {
  "text-input": 0,
  "text-area": 0,
  "number-input": 2,
  selector: 0,
  "multi-selector": 1,
  typeahead: 1,
  tokenizer: 2,
};

it("rings a status field while its editor has focus, not its other buttons", async () => {
  const server = await createServer({
    configFile: false,
    root: path.join(import.meta.dirname, "field-status-client"),
    cacheDir: path.join(
      import.meta.dirname,
      "../node_modules/.vite/field-status",
    ),
    server: { port: 0, host: "127.0.0.1" },
    logLevel: "silent",
    plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
  });
  const browser = await chromium.launch();
  try {
    await server.listen();
    const page = await browser.newPage({ reducedMotion: "reduce" });
    await page.goto(server.resolvedUrls?.local[0] ?? "");
    for (const [name, buttons] of Object.entries(FIELDS)) {
      const box = page.locator(`.astryx-${name}`);
      await box.waitFor();
      const rings = await box.evaluate((element) => {
        const isRinged = (control: HTMLElement) => {
          control.focus();
          return (
            document.activeElement === control &&
            getComputedStyle(element).boxShadow !== "none"
          );
        };
        const controls = [
          element as HTMLElement,
          ...element.querySelectorAll<HTMLElement>("input, textarea, button"),
        ].filter(
          (control) =>
            control.matches("input, textarea, button") &&
            control.closest("[popover]") === null &&
            control.getAttribute("aria-hidden") !== "true",
        );
        const isEditor = (control: HTMLElement) =>
          Object.hasOwn(control.dataset, "astryxFieldEditor");
        return {
          editor: controls.filter(isEditor).map(isRinged),
          other: controls.filter((control) => !isEditor(control)).map(isRinged),
        };
      });
      assert.deepStrictEqual(
        rings,
        { editor: [true], other: Array.from({ length: buttons }, () => false) },
        name,
      );
    }
  } finally {
    await browser.close();
    await server.close();
  }
}, 60_000);
