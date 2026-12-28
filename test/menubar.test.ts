import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("menubar");

const item = (page: Page, name: string) =>
  page.getByRole("menuitem", { name, exact: true });

const waitForFocus = (page: Page, name: string) =>
  page.waitForFunction(
    (text) => document.activeElement?.textContent === text,
    name,
  );

const LOOK = [
  "backgroundColor",
  "borderRadius",
  "boxShadow",
  "color",
  "fontSize",
  "fontWeight",
  "height",
  "paddingLeft",
  "paddingTop",
] as const;

const menuLook = (page: Page, name: string) =>
  page.getByRole("menu", { name }).evaluate(async (menu, names) => {
    const surface = menu.parentElement;
    const row = menu.querySelector('[role="menuitem"]');
    if (surface === null || row === null) throw new Error("the menu is empty");
    await Promise.all(
      surface
        .getAnimations({ subtree: true })
        .map((animation) => animation.finished),
    );
    return [surface, menu, row].map((element) => {
      const style = getComputedStyle(element);
      return names.map((property) => style[property]);
    });
  }, LOOK);

describe("Menubar", () => {
  it("takes one tab stop and moves an open menu along the bar", async () => {
    const page = await newPage();
    await page.goto("/");
    await page.getByRole("menubar", { name: "Editor" }).waitFor();
    await item(page, "File").focus();
    await page.keyboard.press("ArrowRight");
    await waitForFocus(page, "Edit");
    await page.keyboard.press("Enter");
    await waitForFocus(page, "Undo");
    await page.keyboard.press("ArrowLeft");
    await waitForFocus(page, "New");
    await item(page, "Undo").waitFor({ state: "hidden" });
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () => document.querySelector("output")?.textContent === "New",
    );
    await waitForFocus(page, "File");
    await page.keyboard.press("Tab");
    await waitForFocus(page, "Actions");
  }, 60_000);

  it("draws its menus as DropdownMenu does", async () => {
    const page = await newPage();
    await page.goto("/");
    await page.getByRole("button", { name: "Actions" }).press("Enter");
    await waitForFocus(page, "New");
    const dropdown = await menuLook(page, "Actions");
    await page.keyboard.press("Escape");
    await page.getByRole("menu").waitFor({ state: "hidden" });
    await item(page, "File").press("Enter");
    await waitForFocus(page, "New");
    assert.deepStrictEqual(await menuLook(page, "File"), dropdown);
  }, 60_000);

  it("animates the first menu and shows the next at once", async () => {
    const page = await newPage();
    await page.goto("/");
    await page.addStyleTag({
      content: "* { animation-duration: 5s !important }",
    });
    const animations = (name: string) =>
      page
        .getByRole("menu", { name })
        .evaluate((menu) => menu.parentElement?.getAnimations().length);
    await item(page, "File").press("Enter");
    await waitForFocus(page, "New");
    assert.strictEqual(await animations("File"), 1);
    await page.keyboard.press("ArrowRight");
    await waitForFocus(page, "Undo");
    assert.strictEqual(await animations("Edit"), 0);
  }, 60_000);
});
