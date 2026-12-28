import { assert, describe, it } from "@effect/vitest";
import type { BrowserContextOptions, Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("container-reveal");

const open = async (options?: BrowserContextOptions) => {
  const page = await newPage(options);
  await page.goto("/");
  await page.locator('[data-content="loose"]').waitFor();
  return page;
};

/** Once every transition has ended. */
const looks = async (page: Page, name: string, part = "content") => {
  await page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await Promise.all(
      document.getAnimations().map(async (animation) => animation.finished),
    );
  });
  return page.locator(`[data-${part}="${name}"]`).evaluate((element) => {
    const { opacity, position } = getComputedStyle(element);
    return `${opacity} ${position}`;
  });
};

const SHOWN = "1 static";
const HIDDEN = "0 absolute";

/** Points at the row's empty end. */
const hover = (page: Page, name: string) =>
  page.locator(`[data-row="${name}"]`).hover({ position: { x: 900, y: 20 } });

describe("containerReveal", () => {
  it("shows a container's content on hover, and hides what it replaces", async () => {
    const page = await open();
    assert.strictEqual(await looks(page, "plain"), HIDDEN);
    assert.strictEqual(await looks(page, "plain", "inverted"), SHOWN);
    await hover(page, "plain");
    assert.strictEqual(await looks(page, "plain"), SHOWN);
    assert.strictEqual(await looks(page, "plain", "inverted"), "0 static");
    await page.mouse.move(5, 5);
    assert.strictEqual(await looks(page, "plain"), HIDDEN);
    assert.strictEqual(await looks(page, "loose"), SHOWN);
    await page.close();
  }, 60_000);

  it("waits out hoverDelay for the pointer, not for the focus", async () => {
    const page = await open();
    const content = page.locator('[data-content="slow"]');
    const opacity = () =>
      content.evaluate((element) => getComputedStyle(element).opacity);
    await hover(page, "slow");
    await page.waitForTimeout(200);
    assert.strictEqual(await opacity(), "0", "still waiting");
    assert.strictEqual(await looks(page, "slow"), SHOWN);
    await page.mouse.move(5, 5);
    assert.strictEqual(await looks(page, "slow"), HIDDEN);

    await page.getByRole("button", { name: "Edit slow" }).focus();
    await page.waitForTimeout(300);
    assert.strictEqual(await opacity(), "1", "no wait on focus");
    assert.strictEqual(
      await looks(page, "slow", "inverted"),
      SHOWN,
      "focus hides nothing",
    );
    await page.close();
  }, 60_000);

  it("reveals only the content of the container pointed at", async () => {
    const page = await open();
    await hover(page, "outer");
    assert.strictEqual(await looks(page, "outer"), SHOWN);
    assert.strictEqual(await looks(page, "inner"), HIDDEN);
    await page.close();
  }, 60_000);

  it("shows an inactive container's content on focus, not on hover", async () => {
    const page = await open();
    await hover(page, "held");
    assert.strictEqual(await looks(page, "held"), HIDDEN);
    await page.getByRole("button", { name: "Edit held" }).focus();
    assert.strictEqual(await looks(page, "held"), SHOWN);
    await page.close();
  }, 60_000);

  it("always shows the content to a finger", async () => {
    const page = await open({ hasTouch: true, isMobile: true });
    for (const name of ["plain", "slow", "inner", "held"]) {
      assert.strictEqual(await looks(page, name), SHOWN);
      assert.strictEqual(await looks(page, name, "inverted"), SHOWN);
    }
    await page.close();
  }, 60_000);
});
