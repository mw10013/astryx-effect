import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("stepper");

const open = async () => {
  const page = await newPage();
  await page.goto("/");
  await step(page, "Go to step 1: Account").waitFor();
  return page;
};

const step = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

const resize = (page: Page, width: number) =>
  page.locator("#box").evaluate((box: HTMLElement, value) => {
    box.style.width = `${String(value)}px`;
  }, width);

const isCurrent = (page: Page, label: string) =>
  page
    .getByRole("list", { name: "Progress", exact: true })
    .locator(":scope > [aria-current=step]", { hasText: label })
    .waitFor({ state: "attached" });

const isLogged = (page: Page, log: string) =>
  page.locator("output", { hasText: new RegExp(`^${log}$`, "u") }).waitFor();

/** Whether each step's bar takes time to fill. */
const movingBars = (page: Page) =>
  page
    .getByRole("list", { name: "Progress", exact: true })
    .locator(":scope > li > .astryx-step-bar")
    .evaluateAll((bars) =>
      bars.map(
        (bar) => getComputedStyle(bar, "::before").transitionDuration !== "0s",
      ),
    );

describe("Stepper", () => {
  it("sends the pressed step's index and marks the active one", async () => {
    const page = await open();
    await isCurrent(page, "Account");
    await step(page, "Go to step 3: Billing").click();
    await isLogged(page, "2");
    await isCurrent(page, "Billing");
    await step(page, "Go to step 1: Account, completed").press("Enter");
    await isLogged(page, "2 0");
    await isCurrent(page, "Account");
  }, 60_000);

  it("keeps a disabled step focusable, described and inert", async () => {
    const page = await open();
    const locked = step(page, "Go to step 2: Locked");
    await locked.focus();
    await page.keyboard.press("Enter");
    await locked.click({ force: true });
    assert.strictEqual(await locked.getAttribute("aria-disabled"), "true");
    assert.isTrue(
      await locked.evaluate((button) => button === document.activeElement),
    );
    assert.strictEqual(
      await page
        .locator(
          `[id="${String(await locked.getAttribute("aria-describedby"))}"]`,
        )
        .textContent(),
      "Needs a plan",
    );
    // A later press is the only one logged.
    await step(page, "Go to step 4: Review").click();
    await isLogged(page, "3");
  }, 60_000);

  it("steps past disabled steps with Previous and Next when compact", async () => {
    const page = await open();
    await resize(page, 447);
    const next = step(page, "Next step");
    const previous = step(page, "Previous step");
    await next.waitFor();
    assert.strictEqual(await step(page, "Go to step 1: Account").count(), 0);
    assert.strictEqual(await previous.getAttribute("aria-disabled"), "true");
    await next.click();
    await isLogged(page, "2");
    await next.click();
    await isLogged(page, "2 3");
    // The control that turned off keeps the focus.
    assert.strictEqual(await next.getAttribute("aria-disabled"), "true");
    assert.isTrue(
      await next.evaluate((button) => button === document.activeElement),
    );
    await previous.click();
    await isLogged(page, "2 3 2");
    await previous.click();
    await isLogged(page, "2 3 2 0");
    await resize(page, 448);
    await step(page, "Go to step 1: Account").waitFor();
  }, 60_000);

  it("keeps the state of a step's content across steps and layouts", async () => {
    const page = await open();
    const counter = page.getByRole("button", { name: /^Count/u });
    await counter.first().click();
    await counter.last().click();
    await counter.last().click();
    const counts = () => counter.allTextContents();
    await step(page, "Go to step 3: Billing").click();
    await isCurrent(page, "Billing");
    assert.deepStrictEqual(await counts(), ["Count 1", "Count 2"]);
    await resize(page, 300);
    await counter.first().waitFor({ state: "hidden" });
    await resize(page, 800);
    await counter.first().waitFor();
    assert.deepStrictEqual(await counts(), ["Count 1", "Count 2"]);
  }, 60_000);

  it("animates the fill of a single step forward alone", async () => {
    const page = await open();
    assert.deepStrictEqual(await movingBars(page), [
      false,
      false,
      false,
      false,
    ]);
    await step(page, "Go to step 3: Billing").click();
    await isCurrent(page, "Billing");
    assert.notInclude(await movingBars(page), true);
    await step(page, "Go to step 4: Review").click();
    await isCurrent(page, "Review");
    assert.deepStrictEqual(await movingBars(page), [false, false, false, true]);
    await step(page, "Go to step 3: Billing, completed").click();
    await isCurrent(page, "Billing");
    assert.notInclude(await movingBars(page), true);
  }, 60_000);
});
