import path from "node:path";

import { afterAll, assert, beforeAll, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { type Browser, chromium, type Page } from "playwright";
import { createServer, type ViteDevServer } from "vite";

const PRESSES = ["Enter", "Space", "mouse"] as const;

const press = (page: Page, name: string, how: (typeof PRESSES)[number]) => {
  const button = page.getByRole("button", { name, exact: true });
  return how === "mouse" ? button.click() : button.press(how);
};

const assertFocused = async (page: Page, role: string, name: string) => {
  const focused = page.locator(":focus");
  await focused.waitFor({ timeout: 1000 }).catch(() => undefined);
  assert.strictEqual(
    await focused.count(),
    1,
    "an element holds focus, not the page",
  );
  assert.include(await focused.ariaSnapshot(), `- ${role} "${name}"`);
};

describe("A button that leaves with its empty state", () => {
  let server: ViteDevServer;
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    server = await createServer({
      configFile: false,
      root: path.join(import.meta.dirname, "empty-state-focus-client"),
      cacheDir: path.join(
        import.meta.dirname,
        "../node_modules/.vite/empty-state-focus",
      ),
      server: { port: 0, host: "127.0.0.1" },
      logLevel: "silent",
      plugins: [stylex.vite({ dev: true, classNamePrefix: "app" })],
    });
    await server.listen();
    browser = await chromium.launch();
    page = await browser.newPage();
  }, 60_000);

  afterAll(async () => {
    await browser.close();
    await server.close();
  });

  describe.each(PRESSES)("pressed by %s", (how) => {
    it("Compose and Clear inbox keep focus on the inbox", async () => {
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      await press(page, "Compose", how);
      await page.getByText("Draft 1", { exact: true }).waitFor();
      await assertFocused(page, "group", "Inbox");
      await page.keyboard.press("Tab");
      await assertFocused(page, "button", "Clear inbox");

      await press(page, "Clear inbox", how);
      await page.getByText("No messages", { exact: true }).waitFor();
      await assertFocused(page, "group", "Inbox");
      await page.keyboard.press("Tab");
      await assertFocused(page, "button", "Compose");
    }, 30_000);

    it("Clear search puts focus in the search field", async () => {
      await page.goto(server.resolvedUrls?.local[0] ?? "");
      await press(page, "Clear search", how);
      await page.getByText("Banana", { exact: true }).waitFor();
      await assertFocused(page, "textbox", "Search fruit");
      await page.keyboard.type("che");
      await page
        .getByText("Banana", { exact: true })
        .waitFor({ state: "detached" });
      assert.isTrue(
        await page.getByText("Cherry", { exact: true }).isVisible(),
      );
    }, 30_000);

    it.each([
      { name: "Clear filters", query: "no such line" },
      { name: "Clear all filters", query: "a" },
    ])(
      "$name on the table page puts focus in the search field",
      async ({ name, query }) => {
        await page.goto(server.resolvedUrls?.local[0] ?? "");
        const search = page.getByRole("textbox", {
          name: "Search line items",
        });
        await search.click();
        await page.keyboard.type(query);
        await press(page, name, how);
        await page
          .getByRole("button", { name, exact: true })
          .waitFor({ state: "detached" });
        assert.strictEqual(await search.inputValue(), "");
        await assertFocused(page, "textbox", "Search line items");
      },
      30_000,
    );
  });
});
