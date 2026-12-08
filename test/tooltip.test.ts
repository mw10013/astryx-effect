import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("Tooltip", () => {
  it("describes its trigger unless it repeats its name, hidden until hovered", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "tooltip-client"),
      cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/tooltip"),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      const output = page.locator("output");
      await output.waitFor();
      const tooltip = page.getByRole("tooltip", {
        name: "Jump to a folder",
        includeHidden: true,
      });

      // Closed, the tooltip stays in the page as the trigger's description.
      assert.strictEqual(
        await page
          .getByRole("button", { name: "Jump" })
          .getAttribute("aria-describedby"),
        await tooltip.getAttribute("id"),
      );
      assert.isFalse(await tooltip.isVisible());
      // Nothing of it takes the pointer from the button before its trigger.
      await page.getByRole("button", { name: "Next" }).click({ timeout: 2000 });
      assert.strictEqual(await output.textContent(), "next=1");

      await page.getByRole("button", { name: "Jump" }).hover();
      await tooltip.waitFor({ state: "visible" });
      await page.keyboard.press("Escape");
      await tooltip.waitFor({ state: "hidden" });

      // By default a tooltip that adds to the trigger's name describes it.
      const describedBy = await page
        .getByRole("button", { name: "Archive", exact: true })
        .getAttribute("aria-describedby");
      assert.isNotNull(describedBy, "Archive has no aria-describedby");
      const archive = page.locator(`[id="${describedBy}"]`);
      assert.strictEqual(await archive.getAttribute("role"), "tooltip");
      assert.strictEqual(
        await archive.textContent(),
        "Archive this conversation",
      );
      assert.isFalse(await archive.isVisible());
      await page.getByRole("button", { name: "Archive", exact: true }).hover();
      await archive.waitFor({ state: "visible" });

      // One that repeats the name, by text or `aria-label`, doesn't.
      for (const name of ["Save", "Copy"]) {
        assert.isNull(
          await page
            .getByRole("button", { name, exact: true })
            .getAttribute("aria-describedby"),
          name,
        );
      }
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
