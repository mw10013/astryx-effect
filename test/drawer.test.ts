import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("Drawer", () => {
  it("opens, closes on Escape and gives focus back to what opened it", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "drawer-client"),
      cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/drawer"),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      const trigger = page.getByRole("button", {
        name: "Show details",
        exact: true,
      });
      await trigger.click();

      const drawer = page.getByRole("dialog", { name: "Details" });
      await drawer.waitFor();
      await page.waitForFunction(() =>
        document
          .querySelector('[role="dialog"]')
          ?.contains(document.activeElement),
      );
      // The slide in: the starting style's frame, then the transition.
      await drawer.evaluate(
        (el) =>
          new Promise<void>((resolve) => {
            const settled = () => {
              if (
                Object.hasOwn(el.dataset, "startingStyle") ||
                el.getAnimations().length > 0
              )
                requestAnimationFrame(settled);
              else resolve();
            };
            settled();
          }),
      );
      const box = await drawer.boundingBox();
      // The drawer rests against the viewport's end edge, 400px wide.
      assert.deepStrictEqual(
        { x: box?.x, width: box?.width },
        { x: (page.viewportSize()?.width ?? 0) - 400, width: 400 },
      );

      await page.keyboard.press("Escape");
      await page.waitForFunction(
        () => document.querySelector("output")?.textContent === "open=false",
      );
      await drawer.waitFor({ state: "detached" });
      assert.isTrue(
        await trigger.evaluate((el) => el === document.activeElement),
      );
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
