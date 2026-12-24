import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium, type Locator, webkit } from "playwright";
import { createServer } from "vite";

const fadesAt = (viewport: Locator, left: number) =>
  viewport.evaluate(async (element, scrollLeft) => {
    element.scrollLeft = scrollLeft;
    for (let frame = 0; frame < 2; frame += 1)
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });
    const mask = getComputedStyle(element).maskImage;
    return [
      /^linear-gradient\((?:to right|90deg), rgba\(0, 0, 0, 0\)/u.test(mask) &&
        "start",
      mask.endsWith("rgba(0, 0, 0, 0))") && "end",
    ].filter((edge) => edge !== false);
  }, left);

describe("scroll edge fade", () => {
  it.each([chromium, webkit])(
    "marks each edge that hides code, and none while focused",
    async (engine) => {
      const server = await createServer({
        configFile: false,
        root: path.join(import.meta.dirname, "scroll-edge-fade-client"),
        cacheDir: path.join(
          import.meta.dirname,
          `../node_modules/.vite/scroll-edge-fade-${engine.name()}`,
        ),
        server: { port: 0, host: "127.0.0.1" },
        logLevel: "silent",
        plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
      });
      const browser = await engine.launch();
      try {
        await server.listen();
        const page = await browser.newPage();
        await page.goto(server.resolvedUrls?.local[0] ?? "");
        const viewports = page.getByRole("group", { name: "Code" });
        const [short, long, huge] = [0, 1, 2].map((n) => viewports.nth(n));
        assert.isDefined(short);
        assert.isDefined(long);
        assert.isDefined(huge);
        await huge.waitFor();

        assert.deepStrictEqual(await fadesAt(short, 0), []);
        assert.deepStrictEqual(await fadesAt(long, 0), ["end"]);
        assert.deepStrictEqual(await fadesAt(long, 100), ["start", "end"]);
        assert.deepStrictEqual(await fadesAt(long, 100_000), ["start"]);
        assert.deepStrictEqual(await fadesAt(huge, 0), ["end"]);
        assert.deepStrictEqual(await fadesAt(huge, 10), ["start", "end"]);
        assert.deepStrictEqual(await fadesAt(huge, 10_000_000), ["start"]);

        await long.evaluate((element) => {
          element.tabIndex = 0;
        });
        await page.keyboard.press("Tab");
        await long.focus();
        assert.isTrue(
          await long.evaluate((element) => element.matches(":focus-visible")),
        );
        assert.deepStrictEqual(await fadesAt(long, 0), []);
        assert.deepStrictEqual(await fadesAt(long, 100), []);
      } finally {
        await browser.close();
        await server.close();
      }
    },
    60_000,
  );
});
