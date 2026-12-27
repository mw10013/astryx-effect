import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("app-shell");

describe("AppShell at a phone's width", () => {
  // Astryx draws the menu button in its own bar without a top nav, and in a
  // top nav only through its TopNav's phone bar.
  it("puts the menu button in its own bar, or after a top nav given as a function", async () => {
    const page = await newPage({
      viewport: { width: 375, height: 640 },
    });
    const menuButtons = async (query: string) => {
      await page.goto(`/${query}`);
      await page.getByRole("main").waitFor();
      // The shell reads the width after it mounts.
      await page.waitForFunction(
        () =>
          !document.querySelector(
            '[role="navigation"][aria-label="Side navigation"]',
          ),
      );
      return page.getByRole("button", { name: "Open navigation" }).count();
    };
    assert.deepStrictEqual(
      {
        none: await menuButtons(""),
        content: await menuButtons("?topNav=content"),
        function: await menuButtons("?topNav=function"),
      },
      { none: 1, content: 0, function: 1 },
    );
  }, 60_000);

  // Astryx's TopNav keeps its heading and end content in the phone bar and
  // moves its items into the drawer, with no side nav needed.
  it("moves a TopNav's items into a drawer that the app closes on a pick, with no side nav", async () => {
    const page = await newPage({
      viewport: { width: 390, height: 640 },
    });
    await page.goto(`/?topNav=items&sideNav=none`);
    const toggle = page.getByRole("button", { name: "Open navigation" });
    await toggle.waitFor();
    const bar = page.getByRole("navigation", { name: "Top navigation" });
    const item = page.getByRole("link", { name: "Organizations" });
    assert.deepStrictEqual(
      {
        heading: await bar.getByText("Acme").isVisible(),
        end: await bar.getByText("ada@example.com").isVisible(),
        item: await item.count(),
      },
      { heading: true, end: true, item: 0 },
    );

    await toggle.click();
    const drawer = page.getByRole("dialog", { name: "Navigation" });
    await drawer.waitFor();
    const heading = await drawer.getByText("Acme").boundingBox();
    assert.isNotNull(heading);
    await page.mouse.move(heading.x + 1, heading.y + 8);
    await page.mouse.down();
    await page.mouse.move(heading.x + 250, heading.y + 8, { steps: 10 });
    assert.include(
      await page.evaluate(() => getSelection()?.toString()),
      "Acme",
    );
    await page.mouse.up();

    await drawer.getByRole("link", { name: "Organizations" }).click();
    await drawer.waitFor({ state: "detached" });
    await page.waitForURL(/#organizations$/u);

    // Wide, the item is back in the bar and there is no menu button.
    await page.setViewportSize({ width: 1024, height: 640 });
    await item.waitFor();
    assert.strictEqual(await toggle.count(), 0);
  }, 60_000);
});
