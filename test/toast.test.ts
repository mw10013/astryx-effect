import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium } from "playwright";
import { createServer } from "vite";

describe("Toast", () => {
  it("exposes both live regions before the first toast, lets a click through, and shows a toast that can be dismissed", async () => {
    const server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "toast-client"),
      cacheDir: path.join(import.meta.dirname, "../node_modules/.vite/toast"),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    const browser = await chromium.launch();
    try {
      await server.listen();
      const page = await browser.newPage();
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      const save = page.getByRole("button", { name: "Save" });
      const toast = page.getByRole("dialog", { name: "Saved" });
      await save.waitFor();

      const session = await page.context().newCDPSession(page);
      const { nodes } = await session.send("Accessibility.getFullAXTree");
      assert.sameMembers(
        nodes.flatMap(({ ignored, properties = [] }) =>
          properties
            .filter(({ name }) => !ignored && name === "live")
            .map(({ value }): unknown => value.value),
        ),
        ["polite", "assertive"],
      );

      await save.click({ timeout: 5000 });
      await toast.waitFor();
      await toast.getByRole("button", { name: "Dismiss notification" }).click();
      await toast.waitFor({ state: "detached" });
    } finally {
      await browser.close();
      await server.close();
    }
  }, 60_000);
});
