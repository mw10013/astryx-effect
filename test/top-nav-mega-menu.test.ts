import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("top-nav-mega-menu");

const openPage = async (query = "") => {
  const page = await newPage();
  await page.goto(`/${query}`);
  const shop = page.getByRole("button", { name: "Shop" });
  await shop.waitFor();
  return {
    page,
    shop,
    brands: page.getByRole("button", { name: "Brands" }),
    shopPanel: page.getByRole("group", { name: "Shop" }),
    brandsPanel: page.getByRole("group", { name: "Brands" }),
  };
};

describe("TopNavMegaMenu", () => {
  it("opens by hover, and closes when the pointer leaves", async () => {
    const { page, shop, shopPanel } = await openPage();
    await shop.hover();
    await shopPanel.waitFor();
    await page.mouse.move(5, 600);
    await shopPanel.waitFor({ state: "detached" });
  }, 60_000);

  it("shows one panel at a time, by a press and by hover", async () => {
    const { shop, brands, shopPanel, brandsPanel } = await openPage();
    await shop.click();
    await shopPanel.waitFor();
    // The press keeps Shop open, so only Brands opening closes it.
    await brands.hover();
    await brandsPanel.waitFor();
    await shopPanel.waitFor({ state: "detached" });
    await shop.click();
    await shopPanel.waitFor();
    await brandsPanel.waitFor({ state: "detached" });
  }, 60_000);

  it("opens by keyboard, tabs into the panel, and Escape returns to the trigger", async () => {
    const { page, shop, shopPanel } = await openPage();
    await shop.focus();
    await page.keyboard.press("Enter");
    await shopPanel.waitFor();
    await page.keyboard.press("Tab");
    assert.strictEqual(
      await page.evaluate(() => document.activeElement?.textContent),
      "Womenswear",
    );
    await page.keyboard.press("Escape");
    await shopPanel.waitFor({ state: "detached" });
    assert.strictEqual(
      await page.evaluate(() => document.activeElement?.textContent),
      "Shop",
    );
  }, 60_000);

  it("closes when an item or the featured link is picked", async () => {
    const { page, shop, shopPanel } = await openPage();
    for (const [name, hash] of [
      ["Womenswear", "#item"],
      ["Shop the edit", "#featured"],
    ] as const) {
      await shop.click();
      await page.getByRole("link", { name }).click();
      await shopPanel.waitFor({ state: "detached" });
      assert.strictEqual(new URL(page.url()).hash, hash);
    }
  }, 60_000);

  it("opens its links inline in the drawer, and draws nothing in the phone bar", async () => {
    const drawer = await openPage("?renderMode=drawer-content");
    const item = drawer.page.getByRole("link", { name: "Womenswear" });
    assert.strictEqual(await item.count(), 0);
    await drawer.shop.click();
    await item.waitFor();

    const page = await newPage();
    await page.goto("/?renderMode=mobile-bar");
    await page.getByRole("navigation").waitFor({ state: "attached" });
    assert.strictEqual(await page.getByRole("button").count(), 0);
  }, 60_000);
});

it("notifies the app when the popup or inline drawer section opens and closes", async () => {
  for (const mode of ["default", "drawer-content"]) {
    const { page, shop } = await openPage(`?renderMode=${mode}`);
    await shop.press("Enter");
    await page.getByText("Shop: open", { exact: true }).waitFor();
    await shop.press("Enter");
    await page.getByText("Shop: closed", { exact: true }).waitFor();
  }
}, 60_000);

it("dispatches native actions and returns focus after closing the panel", async () => {
  const { page, shop, shopPanel } = await openPage();
  for (const [index, input] of ["Enter", "Space", "pointer"].entries()) {
    await shop.press("Enter");
    const action = shopPanel.getByRole("button", { name: "Run action" });
    await (input === "pointer" ? action.click() : action.press(input));
    await page
      .getByText(`Actions: ${String(index + 1)}`, { exact: true })
      .waitFor();
    await shopPanel.waitFor({ state: "hidden" });
    await page.waitForFunction(
      () => document.activeElement?.textContent === "Shop",
    );
  }
  await shop.press("Enter");
  await shopPanel.getByRole("button", { name: "Open settings" }).press("Enter");
  const dialog = page.getByRole("dialog", { name: "Action settings" });
  await dialog.waitFor();
  await page.waitForFunction(
    () => document.activeElement?.textContent === "Done",
  );
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
  await page.waitForFunction(
    () => document.activeElement?.textContent === "Shop",
  );
}, 60_000);
