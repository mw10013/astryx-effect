import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";
import { touchOf } from "./touch.ts";

const newPage = clientPages("drawer");

describe("Drawer", () => {
  const open = async () => {
    const page = await newPage();
    page.setDefaultTimeout(10_000);
    await page.goto("/");
    return page;
  };

  it("opens named by its header's title, keeps a mouse drag for the text, and closes", async () => {
    const page = await open();
    const trigger = page.getByRole("button", { name: "Show details" });
    await trigger.click();
    const drawer = page.getByRole("dialog", {
      name: "Ada Lovelace",
      exact: true,
    });
    await drawer.waitFor();
    await page.waitForFunction(() => {
      const popup = document.querySelector("[role=dialog]");
      return (
        popup !== null &&
        popup.getAnimations().length === 0 &&
        popup.getBoundingClientRect().right === innerWidth
      );
    });

    const text = drawer.getByText("Joined the analytical engine");
    const box = await text.boundingBox();
    const x = (box?.x ?? 0) + 1;
    const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 300, y, { steps: 10 });
    await page.mouse.up();
    assert.include(
      await page.evaluate(() => String(getSelection())),
      "analytical",
    );
    await page.waitForTimeout(300);
    assert.isTrue(await drawer.isVisible(), "the drag closed the drawer");

    await drawer.getByRole("button", { name: "Close" }).click();
    await drawer.waitFor({ state: "detached" });
    assert.isTrue(
      await trigger.evaluate((el) => el === document.activeElement),
    );
  }, 60_000);

  it("leaves the page usable with modal: false", async () => {
    const page = await open();
    await page.getByRole("button", { name: "Show help" }).click();
    const drawer = page.getByRole("dialog", { name: "Help", exact: true });
    await drawer.waitFor();
    await page.getByRole("button", { name: "Count" }).click();
    await page.getByText("count=1").waitFor();
    assert.isTrue(await drawer.isVisible());
    await page.keyboard.press("Escape");
    await drawer.waitFor({ state: "detached" });
  }, 60_000);
});

it("can fill the width on a phone", async () => {
  const page = await newPage({ viewport: { width: 390, height: 844 } });
  await page.goto("/?full");
  await page.getByRole("button", { name: "Show details" }).click();
  const drawer = page.getByRole("dialog", { name: "Ada Lovelace" });
  await drawer.waitFor();
  assert.equal(
    await drawer.evaluate((element) => element.getBoundingClientRect().width),
    390,
  );
}, 60_000);

it("dismisses the RTL end panel toward the left edge", async () => {
  const page = await newPage({
    hasTouch: true,
    viewport: { width: 520, height: 700 },
    reducedMotion: "reduce",
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Show details" }).click();
  const panel = page.getByRole("dialog");
  await panel.waitFor();
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  await page.waitForFunction(
    () =>
      document.querySelector('[role="dialog"]')?.getBoundingClientRect()
        .left === 0,
  );
  const touch = await touchOf(page);
  await touch.drag([280, 300], [10, 300]);
  await panel.waitFor({ state: "hidden" });
}, 60_000);
