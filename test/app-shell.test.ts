import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";
import { touchOf } from "./touch.ts";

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

it("hides and restores both app navigation regions from a top nav action", async () => {
  const page = await newPage({ viewport: { width: 1200, height: 850 } });
  await page.goto("/?topNav=action");
  const action = page.getByRole("button", { name: "Focus mode" });
  const inbox = page.getByRole("link", { name: "Inbox" });
  await action.press("Enter");
  await action.waitFor({ state: "hidden" });
  await inbox.waitFor({ state: "hidden" });
  assert.equal(await page.locator('a[href="#inbox"]').count(), 1);
  await page.getByRole("button", { name: "Main" }).click();
  await action.waitFor();
  await inbox.waitFor();
}, 60_000);

it("draws a custom navigation toggle and drawer strictly below the custom breakpoint", async () => {
  const page = await newPage({ viewport: { width: 900, height: 760 } });
  await page.goto("/?custom");
  const toggle = page.getByRole("button", { name: "Open workspace" });
  const inbox = page.getByRole("link", { name: "Inbox" });
  await inbox.waitFor();
  assert.equal(await toggle.count(), 0);
  await page.setViewportSize({ width: 899, height: 760 });
  await toggle.click();
  const drawer = page.getByRole("dialog", { name: "Workspace" });
  await drawer.getByRole("link", { name: "Shared files" }).waitFor();
  assert.equal(await drawer.getByRole("link", { name: "Inbox" }).count(), 0);
  await page.keyboard.press("Escape");
  await drawer.waitFor({ state: "hidden" });
  assert.isTrue(
    await toggle.evaluate((element) => element === document.activeElement),
  );
}, 60_000);

it("opens custom navigation from the default toggle beside a static header", async () => {
  const page = await newPage({ viewport: { width: 390, height: 844 } });
  await page.goto("/?topNav=content&custom&defaultToggle");
  await page.getByText("Acme", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page
    .getByRole("dialog", { name: "Workspace" })
    .getByRole("link", { name: "Shared files" })
    .waitFor();
}, 60_000);

it("opens a standalone navigation drawer on the chosen side", async () => {
  const page = await newPage({ viewport: { width: 390, height: 844 } });
  await page.goto("/?standalone");
  await page.getByRole("button", { name: "Choose a team" }).click();
  const drawer = page.getByRole("dialog", { name: "Teams" });
  await drawer.getByRole("link", { name: "Engineering" }).waitFor();
  assert.equal(
    await drawer.evaluate((e) => e.getBoundingClientRect().width),
    260,
  );
  await page.waitForFunction(
    () =>
      Math.abs(
        document.querySelector('[role="dialog"]')?.getBoundingClientRect()
          .left ?? 1000,
      ) < 1,
  );
  await drawer.getByRole("button", { name: "Close navigation" }).click();
  await drawer.waitFor({ state: "hidden" });
}, 60_000);

it("removes the phone navigation toggle while both default regions are hidden", async () => {
  const page = await newPage({ viewport: { width: 390, height: 640 } });
  await page.goto("/?topNav=items");
  const toggle = page.getByRole("button", { name: "Open navigation" });
  const focus = page.getByRole("button", { name: "Main" });
  await toggle.waitFor();
  await focus.click();
  await toggle.waitFor({ state: "hidden" });
  await focus.click();
  await toggle.click();
  await page.getByRole("dialog", { name: "Navigation" }).waitFor();
}, 60_000);

it("dismisses the RTL end panel toward the left edge", async () => {
  const page = await newPage({
    hasTouch: true,
    viewport: { width: 520, height: 700 },
    reducedMotion: "reduce",
  });
  await page.goto("/");
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  await page.getByRole("button", { name: "Open navigation" }).click();
  const panel = page.getByRole("dialog");
  await panel.waitFor();
  const touch = await touchOf(page);
  await touch.drag([280, 300], [10, 300]);
  await panel.waitFor({ state: "hidden" });
}, 60_000);
