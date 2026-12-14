import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("Table sort", () => {
  it("sorts from the Sort button, the heading's label and Shift, not a mouse press in the padding", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "table-sort-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/table-sort",
      ),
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
      const shows = async (text: string) => {
        await page.waitForFunction(
          (expected) =>
            document.querySelector("output")?.textContent === expected,
          text,
        );
      };

      const sortName = page.getByRole("button", { name: "Name", exact: true });
      assert.strictEqual(
        await sortName.getAttribute("aria-label"),
        null,
        "the Sort button keeps no label of its own",
      );
      await page
        .getByRole("columnheader", { name: "Name", exact: true })
        .waitFor();

      await sortName.click();
      await shows("name:ascending");
      await page.getByText("Name", { exact: true }).click();
      await shows("name:descending");

      await page
        .getByText("Age", { exact: true })
        .click({ modifiers: ["Shift"] });
      await shows("name:descending,age:ascending");

      const box = await page
        .getByRole("columnheader", { name: "Age", exact: true })
        .boundingBox();
      assert.isNotNull(box);
      if (box !== null) await page.mouse.click(box.x + 2, box.y + 2);
      await page.getByText("Age", { exact: true }).click();
      await shows("age:descending");

      await page
        .getByRole("columnheader", { name: "Stock value", exact: true })
        .waitFor();
      await page.getByRole("button", { name: "About stock value" }).click();
      await shows("age:descending");
      await page
        .getByRole("button", { name: "Stock value", exact: true })
        .click();
      await shows("stock:ascending");
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
