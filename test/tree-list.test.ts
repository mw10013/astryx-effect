import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("tree-list");

const row = (page: Page, name: string) =>
  page.getByRole("treeitem", { name, exact: true });

const open = async () => {
  const page = await newPage();
  await page.goto("/");
  await row(page, "src").waitFor();
  return page;
};

const hasFocus = (page: Page, name: string) =>
  page.waitForFunction((label) => {
    const { activeElement } = document;
    const labelId = activeElement?.getAttribute("aria-labelledby") ?? "";
    return (
      activeElement?.role === "treeitem" &&
      document.querySelector(`#${labelId}`)?.textContent === label
    );
  }, name);

const press = async (page: Page, key: string, focused: string) => {
  await page.keyboard.press(key);
  await hasFocus(page, focused);
};

const isLogged = (page: Page, log: string) =>
  page.locator("output", { hasText: new RegExp(`^${log}$`, "u") }).waitFor();

describe("TreeList", () => {
  it("moves, expands, collapses and activates by key", async () => {
    const page = await open();
    await press(page, "Tab", "src");
    await press(page, "ArrowRight", "src");
    await row(page, "App").waitFor();
    await press(page, "ArrowRight", "App");
    await page.keyboard.press("Enter");
    await isLogged(page, "App");
    await press(page, "ArrowDown", "Link");
    await page.keyboard.press("Enter");
    await page.waitForURL("**/#link");
    await press(page, "ArrowDown", "docs");
    await press(page, "Enter", "docs");
    await row(page, "Readme").waitFor({ state: "detached" });
    await press(page, "ArrowUp", "Link");
    await press(page, "ArrowLeft", "src");
    await press(page, "End", "docs");
    await press(page, "Home", "src");
    await press(page, "ArrowLeft", "src");
    await row(page, "App").waitFor({ state: "detached" });
    assert.strictEqual(
      await page
        .getByRole("tree", { name: "Files" })
        .locator("[tabindex='0']")
        .count(),
      1,
    );
  }, 60_000);

  it("leaves a control in a row its own keys and clicks", async () => {
    const page = await open();
    await row(page, "src").click();
    const remove = page.getByRole("button", { name: "Delete" });
    await remove.click();
    await isLogged(page, "Delete");
    await remove.press("Enter");
    await isLogged(page, "Delete Delete");
  }, 60_000);

  it("moves focus to the folder that collapses around it", async () => {
    const page = await open();
    await press(page, "Tab", "src");
    await press(page, "End", "Readme");
    await press(page, "Escape", "docs");
    await press(page, "ArrowUp", "src");
    await press(page, "ArrowRight", "src");
    await press(page, "ArrowRight", "App");
    await row(page, "src")
      .getByRole("button", { name: "Toggle children" })
      .evaluate((toggle: HTMLElement) => {
        toggle.click();
      });
    await hasFocus(page, "src");
    await press(page, "ArrowDown", "docs");
  }, 60_000);

  it("goes to the visible row that typed text starts", async () => {
    const page = await open();
    await press(page, "Tab", "src");
    await press(page, "r", "Readme");
    await press(page, "Home", "src");
    await press(page, "ArrowRight", "src");
    await row(page, "App").waitFor();
    // The kit forgets typed text after 750 ms.
    await page.waitForTimeout(800);
    await press(page, "l", "Link");
    await page.waitForTimeout(800);
    await press(page, "a", "App");
    await page.waitForTimeout(800);
    await page.keyboard.press(" ");
    await isLogged(page, "App");
  }, 60_000);

  it("leaves a text field in a label its keys", async () => {
    const page = await open();
    const rename = page.getByRole("textbox", { name: "Rename" });
    await rename.click();
    await page.keyboard.type("report x");
    await page.keyboard.press("Home");
    await page.keyboard.type("a");
    assert.strictEqual(await rename.inputValue(), "areport x");
  }, 60_000);

  it("takes a space in typed text as part of the name", async () => {
    const page = await open();
    await press(page, "Tab", "src");
    await press(page, "Tab", "My notes");
    await page.keyboard.type("my");
    await page.keyboard.type(" p");
    await hasFocus(page, "My photos");
    assert.strictEqual(await page.locator("output").textContent(), "");
  }, 60_000);
});
