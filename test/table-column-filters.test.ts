import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("Table column filters example", () => {
  it("keeps focus in the table after Clear filters, by keyboard and by mouse", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "table-column-filters-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/table-column-filters",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      const table = page.getByRole("table", { name: "Service jobs" });
      const clear = table.getByRole("button", { name: "Clear filters" });
      const funnel = table.getByRole("button", { name: "Filter Summary" });

      for (const press of [
        () => clear.press("Enter"),
        () => clear.press("Space"),
        () => clear.click(),
      ]) {
        await page.goto(server.resolvedUrls?.local[0] ?? "");
        await funnel.click();
        const dialog = page.getByRole("dialog", { name: "Filter Summary" });
        await dialog.getByRole("textbox").fill("no such job");
        await dialog.getByRole("button", { name: "Apply" }).click();
        await page.waitForFunction(
          () =>
            document.activeElement?.getAttribute("aria-label") ===
            "Filter Summary",
        );
        await press();
        await table.getByText("Boiler pilot fails to stay lit").waitFor();

        const focused = page.locator(":focus");
        await focused.waitFor({ timeout: 1000 }).catch(() => undefined);
        assert.deepStrictEqual(
          await focused.evaluateAll((elements) =>
            elements.map((element) => [
              element.role,
              element.getAttribute("aria-label"),
            ]),
          ),
          [["group", "Service jobs"]],
        );
        await page.keyboard.press("Tab");
        assert.isTrue(
          await funnel.evaluate(
            (element) => element === document.activeElement,
          ),
          "Tab goes on to the first funnel",
        );
      }
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
