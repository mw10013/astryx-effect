import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("A control's focus", () => {
  it("stays when a sibling before the control comes or goes", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "focus-keys-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/focus-keys",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      page.setDefaultTimeout(10_000);
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      const keepsFocus = async (name: string, key: string, sibling: string) => {
        const button = page.getByRole("button", { name, exact: true });
        await button.focus();
        await page.keyboard.press(key);
        await page.getByText(sibling).waitFor({ state: "attached" });
        return button.evaluate((el) => el === document.activeElement);
      };
      assert.deepStrictEqual(
        {
          listItem: await keepsFocus("Done", "Enter", "Finished"),
          tableSort: await keepsFocus("Age", "Shift+Enter", "Priority 2 of 2"),
        },
        { listItem: true, tableSort: true },
      );
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
