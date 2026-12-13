import path from "node:path";

import { assert, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { chromium, type Page } from "playwright";
import { createServer } from "vite";

const withPage = async (journey: (page: Page) => Promise<void>) => {
  const server = await createServer({
    configFile: false,
    root: path.join(import.meta.dirname, "multi-selector-client"),
    cacheDir: path.join(
      import.meta.dirname,
      "../node_modules/.vite/multi-selector",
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
    await page.locator("output").waitFor();
    await journey(page);
  } finally {
    await browser.close();
    await server.close();
  }
};

const outputIs = (page: Page, text: string) =>
  page.waitForFunction(
    (expected) => document.querySelector("output")?.textContent === expected,
    text,
    { timeout: 2000 },
  );

describe("MultiSelector", () => {
  it(
    "shows two picked options as badges, and selects all and clears",
    () =>
      withPage(async (page) => {
        const trigger = page.getByRole("combobox", {
          name: "Tags",
          exact: true,
        });
        const badges = page
          .locator(".astryx-multi-selector")
          .first()
          .locator(".astryx-badge");
        const list = page.getByRole("listbox");
        const option = (name: string | RegExp) =>
          page.getByRole("option", { name, exact: typeof name === "string" });

        // Each pick toggles its option and leaves the list open.
        await trigger.click();
        await list.waitFor();
        await option("Sale").click();
        await option("Gift idea").click();
        await outputIs(page, "tags=sale,gift");
        assert.deepStrictEqual(await badges.allTextContents(), [
          "Sale",
          "Gift idea",
        ]);
        assert.isTrue(await list.isVisible());

        // Select all adds every enabled option; again, it clears them.
        await option(/^Select all/u).click();
        await outputIs(page, "tags=sale,gift,new");
        assert.deepStrictEqual(await badges.allTextContents(), [
          "Sale",
          "Gift idea",
          "New arrival",
        ]);
        await option(/^Select all/u).click();
        await outputIs(page, "tags=");

        // The clear button empties the selection.
        await option("New arrival").click();
        await outputIs(page, "tags=new");
        await page.keyboard.press("Escape");
        await list.waitFor({ state: "hidden" });
        await page.getByRole("button", { name: "Clear all Tags" }).click();
        await outputIs(page, "tags=");
        assert.strictEqual(await badges.count(), 0);
      }),
    60_000,
  );

  it(
    "with search, selects all of the options the query matches",
    () =>
      withPage(async (page) => {
        await page
          .getByRole("combobox", { name: "Searched tags", exact: true })
          .click();
        const search = page.getByRole("combobox", { name: "Search options" });
        await search.waitFor();
        await search.pressSequentially("gi");
        await page
          .getByRole("option", { name: "Gift idea", exact: true })
          .waitFor();
        assert.deepStrictEqual(
          await page.getByRole("option").allTextContents(),
          ["Select all", "Gift idea"],
        );
        await page.getByRole("option", { name: /^Select all/u }).click();
        await outputIs(page, "tags=gift");
      }),
    60_000,
  );
});
