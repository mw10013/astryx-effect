import { assert, describe, it } from "@effect/vitest";
import type { BrowserContextOptions, Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("table-tree");

const open = async (viewport: BrowserContextOptions["viewport"] = null) => {
  const page = await newPage({
    viewport: viewport ?? { width: 1280, height: 1000 },
  });
  await page.goto("/");
  await row(page, "src").waitFor();
  return page;
};

const row = (page: Page, name: string) =>
  page.getByRole("row").filter({
    has: page.getByRole("link", { name, exact: true }),
  });

const names = (page: Page) =>
  page.locator("tbody").getByRole("link").allInnerTexts();

const trail = (page: Page) =>
  page
    .getByRole("navigation", { name: "Folder path" })
    .getByRole("listitem")
    .allInnerTexts()
    .then((texts) => texts.map((text) => text.replaceAll(/\s|\//gu, "")));

const focusIsIn = (page: Page, name: string) =>
  page.waitForFunction(
    (expected) =>
      document.activeElement?.closest("tr")?.querySelector("a")?.textContent ===
      expected,
    name,
  );

describe("Repository tree", () => {
  it("shows a folder's newest commit, and sorts inside each folder", async () => {
    const page = await open();
    await row(page, "src").getByText("2 hours ago").waitFor();
    assert.strictEqual(await row(page, "src").getAttribute("aria-level"), "1");
    assert.strictEqual(
      await row(page, "main.ts").getAttribute("aria-level"),
      "2",
    );
    await page.getByRole("button", { name: "Name", exact: true }).click();
    await page
      .getByRole("columnheader", { name: "Name" })
      .and(page.locator("[aria-sort=ascending]"))
      .waitFor();
    assert.deepStrictEqual((await names(page)).slice(0, 8), [
      ".github",
      "docs",
      "src",
      "components",
      "lib",
      "main.ts",
      "ui.tsx",
      "tests",
    ]);
    await page.close();
  }, 60_000);

  it("walks the tree by arrow keys and opens a folder with Enter", async () => {
    const page = await open();
    await row(page, "docs").focus();
    await page.keyboard.press("ArrowRight");
    await row(page, "architecture").waitFor();
    await page.keyboard.press("ArrowDown");
    await focusIsIn(page, "architecture");
    await page.keyboard.press("ArrowLeft");
    await focusIsIn(page, "docs");
    await page.keyboard.press("Enter");
    await page.getByRole("heading", { name: "Documentation" }).waitFor();
    assert.deepStrictEqual(await trail(page), ["canvas-editor", "docs"]);
    assert.strictEqual(
      await row(page, "docs").getAttribute("aria-current"),
      "true",
    );
    await focusIsIn(page, "docs");
    await page.close();
  }, 60_000);

  it("keeps the focus on the trail when a folder above is picked", async () => {
    const page = await open();
    const crumbIsFocused = (name: string) =>
      page.waitForFunction(
        (expected) =>
          document.activeElement?.closest("nav") !== null &&
          document.activeElement?.textContent === expected,
        name,
      );
    await row(page, "components")
      .getByRole("button", { name: "Expand components" })
      .click();
    await page.getByRole("link", { name: "canvas", exact: true }).click();
    await page.getByRole("button", { name: "Folders above" }).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("menuitem", { name: "src" }).press("Enter");
    await crumbIsFocused("src");
    await page.getByRole("button", { name: "canvas-editor" }).focus();
    await page.keyboard.press("Enter");
    await crumbIsFocused("canvas-editor");
    await page.close();
  }, 60_000);

  it("reaches a file's link from its row", async () => {
    const page = await open();
    await row(page, "main.ts").focus();
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      () => document.activeElement?.textContent === "main.ts",
    );
    await page.close();
  }, 60_000);

  it("folds a deep trail into a menu that leads back up", async () => {
    const page = await open();
    await row(page, "components")
      .getByRole("button", { name: "Expand components" })
      .click();
    await page.getByRole("link", { name: "canvas", exact: true }).click();
    const above = page.getByRole("button", { name: "Folders above" });
    await above.click();
    assert.strictEqual(
      await page.getByRole("tab", { name: "Readme" }).count(),
      0,
      "the folder has no README",
    );
    await page.getByRole("menuitem", { name: "src" }).click();
    await above.waitFor({ state: "detached" });
    assert.deepStrictEqual(await trail(page), ["canvas-editor", "src"]);
    await page.getByRole("button", { name: "canvas-editor" }).click();
    await page.getByRole("tab", { name: "Security" }).click();
    await page.getByText("Report vulnerabilities privately").waitFor();
    await page.close();
  }, 60_000);

  it("opens what a search keeps, and gives the reader's folders back", async () => {
    const page = await open();
    const search = page.getByRole("textbox", { name: "Go to file" });
    await search.fill("rendering");
    await page.getByRole("status").getByText("1 result").waitFor();
    assert.deepStrictEqual(await names(page), [
      "docs",
      "architecture",
      "rendering.md",
    ]);
    await row(page, "docs").getByText("5 days ago").waitFor();
    await search.fill("nothing at all");
    await page.getByText("No matching files").waitFor();
    assert.isTrue(
      await search.evaluate((input) => input === document.activeElement),
    );
    await page.getByRole("button", { name: "Clear search" }).click();
    await row(page, "main.ts").waitFor();
    assert.notInclude(await names(page), "rendering.md");
    assert.isTrue(
      await search.evaluate((input) => input === document.activeElement),
    );
    await page.close();
  }, 60_000);

  it("resizes a column from the keyboard, no narrower than its floor", async () => {
    const page = await open();
    const heading = page.getByRole("columnheader", { name: "Name" });
    const width = async () =>
      Math.round((await heading.boundingBox())?.width ?? 0);
    const handle = heading.getByRole("separator");
    await handle.focus();
    await page.keyboard.press("Home");
    await page.waitForTimeout(200);
    assert.strictEqual(await width(), 240);
    await page.close();
  }, 60_000);

  it("folds its search and its about panel on a phone", async () => {
    const page = await open({ width: 390, height: 800 });
    const search = page.getByRole("textbox", { name: "Go to file" });
    assert.strictEqual(await search.count(), 0);
    await page.getByRole("button", { name: "Go to file" }).click();
    await search.waitFor();
    assert.isTrue(
      await search.evaluate((input) => input === document.activeElement),
    );
    await search.press("Tab");
    await search.waitFor({ state: "detached" });
    assert.strictEqual(await page.getByRole("complementary").count(), 0);
    await page.getByRole("heading", { name: "Contributors" }).waitFor();
    assert.isAtMost(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    await page.close();
  }, 60_000);

  it("says what each demo control would do", async () => {
    const page = await open();
    await page.getByRole("button", { name: "Add file" }).click();
    await page.getByRole("menuitem", { name: "Upload files" }).click();
    await page.getByText("the file upload would open here").first().waitFor();
    await page.getByRole("button", { name: /^Star/u }).click();
    await page.getByText("would be starred here").first().waitFor();
    await page.close();
  }, 60_000);
});
