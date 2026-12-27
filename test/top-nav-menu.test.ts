import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("top-nav-menu");

describe("TopNavMenu", () => {
  it("opens by hover, picks, and takes no clicks while closed", async () => {
    const page = await newPage();
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Products" });
    const menu = page.getByRole("menu", { name: "Products" });
    const output = page.locator("output");
    await trigger.waitFor();

    // The closed menu takes no clicks: the button under it gets them.
    await page.getByRole("button", { name: "Under" }).click({
      position: { x: 40, y: 20 },
    });
    await page.waitForFunction(() =>
      document.querySelector("output")?.textContent?.endsWith("under=1"),
    );

    // Resting the pointer on the trigger opens it; picking a row without
    // a link emits `Picked` with its title and closes the menu.
    await trigger.hover();
    await menu.waitFor();
    await page.getByRole("menuitem", { name: "Security" }).click();
    await menu.waitFor({ state: "hidden" });
    assert.strictEqual(await output.textContent(), "picked=Security under=1");
  }, 60_000);
});
