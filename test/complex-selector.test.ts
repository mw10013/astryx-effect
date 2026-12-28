import { assert, describe, it } from "@effect/vitest";
import type { Locator, Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("complex-selector");

const focused = (element: Locator) =>
  element
    .and(element.page().locator(":focus"))
    .waitFor({ state: "attached", timeout: 2000 });

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

/** The text of the elements that describe the control, in order. */
const description = (control: Locator) =>
  control.evaluate((node) =>
    (node.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.querySelector(`#${id}`)?.textContent),
  );

describe("ComplexSelector", () => {
  const open = async (options = {}) => {
    const page = await newPage(options);
    page.setDefaultTimeout(5000);
    await page.goto("/");
    await page.locator("#closed").waitFor({ state: "attached" });
    return page;
  };

  it("applies, drops and clears a draft by keyboard, with focus into the popup and back", async () => {
    const page = await open();
    const popup = page.getByRole("dialog", { name: "Price", exact: true });
    const low = popup.getByRole("slider").first();

    await button(page, "Price Any price").focus();
    await page.keyboard.press("Enter");
    await focused(low);
    await page.keyboard.press("ArrowRight");
    await popup.getByText("$50 – $1000").waitFor();
    await popup.getByRole("button", { name: "Apply" }).press("Enter");
    await popup.waitFor({ state: "detached" });
    const applied = button(page, "Price Over $50");
    await focused(applied);
    assert.strictEqual(await applied.getAttribute("aria-expanded"), "false");

    await page.keyboard.press("Space");
    await focused(low);
    await page.keyboard.press("ArrowRight");
    await popup.getByText("$100 – $1000").waitFor();
    await page.keyboard.press("Escape");
    await popup.waitFor({ state: "detached" });
    await focused(applied);

    await page.keyboard.press("Enter");
    await popup.getByText("$50 – $1000").waitFor();
    await popup.getByRole("button", { name: "Clear" }).press("Enter");
    await popup.waitFor({ state: "detached" });
    await focused(button(page, "Price Any price"));
  }, 60_000);

  it("opens by a press anywhere on the box or the label, and closes by a second press or one outside", async () => {
    const page = await open();
    const trigger = button(page, "Price Any price");
    const box = page.locator(".astryx-complex-selector").first();
    const popup = page.getByRole("dialog", { name: "Price", exact: true });
    const size = await box.boundingBox();
    // The chevron, past the button's text.
    const chevron = { x: (size?.width ?? 0) - 20, y: 16 };

    await box.click({ position: chevron });
    await popup.waitFor();
    assert.strictEqual(await trigger.getAttribute("aria-expanded"), "true");
    await box.click({ position: chevron });
    await popup.waitFor({ state: "detached" });

    await page.locator("label", { hasText: "Price" }).click();
    await popup.waitFor();
    await page.mouse.click(700, 500);
    await popup.waitFor({ state: "detached" });
    assert.strictEqual(await trigger.getAttribute("aria-expanded"), "false");
  }, 60_000);

  it("names a field by its label and value, and says it is invalid and required", async () => {
    const page = await open();
    const trigger = page.getByRole("button", { name: "Invalid Required $5" });
    assert.strictEqual(await trigger.getAttribute("aria-invalid"), "true");
    assert.strictEqual(await trigger.getAttribute("aria-haspopup"), "dialog");
    assert.sameMembers(await description(trigger), [
      "Per night",
      "Too low",
      "Required",
    ]);
    assert.strictEqual(await page.getByRole("alert").textContent(), "Too low");
  }, 60_000);

  it("never opens while disabled, and says why", async () => {
    const page = await open();
    const trigger = button(page, "Disabled $6");
    assert.isTrue(await trigger.isDisabled());
    assert.sameMembers(await description(trigger), [
      "Per night",
      "Ask an editor",
    ]);
    const box = page.locator(".astryx-complex-selector[title]");
    assert.strictEqual(await box.getAttribute("title"), "Ask an editor");
    await box.click({ force: true });
    await page.locator("label", { hasText: "Disabled" }).click({ force: true });
    await button(page, "Own disabled trigger").click({ force: true });
    // A later field opens, so an earlier request would have shown by now.
    await button(page, "Helped $8").click();
    await button(page, "Inside Helped").waitFor();
    assert.strictEqual(await page.getByRole("dialog").count(), 1);
  }, 60_000);

  it("opens while read-only, says so and draws no chevron", async () => {
    const page = await open();
    const trigger = button(page, "Read-only $7");
    assert.deepStrictEqual(await description(trigger), ["Read-only"]);
    const box = page
      .locator(".astryx-complex-selector")
      .filter({ has: trigger });
    assert.strictEqual(
      await box.locator(".astryx-complex-selector-indicator-icon").count(),
      0,
    );
    await trigger.click();
    await focused(button(page, "Inside Read-only"));
  }, 60_000);

  it("shows the label's help without opening the popup", async () => {
    const page = await open();
    await button(page, "About Helped").click();
    await page.getByText("Before tax").waitFor();
    assert.strictEqual(await page.getByRole("dialog").count(), 0);
  }, 60_000);

  it("closes when Tab leaves the popup, and hangs off a control of the caller's own", async () => {
    const page = await open();
    const own = button(page, "Own trigger");
    await own.press("Enter");
    await focused(button(page, "Inside Own"));
    await page.getByRole("dialog", { name: "Own", exact: true }).waitFor();
    await page.keyboard.press("Escape");
    await page.getByText("Own: escape-key", { exact: true }).waitFor();
    await focused(own);

    await button(page, "Helped $8").press("Enter");
    await focused(button(page, "Inside Helped"));
    await page.keyboard.press("Tab");
    await page.getByText("Helped: focus-out", { exact: true }).waitFor();
    await page
      .getByRole("dialog", { name: "Helped", exact: true })
      .waitFor({ state: "detached" });
  }, 60_000);

  it("keeps a wide, tall popup inside a phone's screen and scrolls it", async () => {
    const page = await open({
      viewport: { width: 360, height: 640 },
      hasTouch: true,
    });
    await button(page, "Wide $9").tap();
    const popup = page.getByRole("dialog", { name: "Wide", exact: true });
    await popup.waitFor();
    const box = await popup.boundingBox();
    assert.isNotNull(box);
    if (box === null) return;
    assert.isAtLeast(box.x, 0);
    assert.isAtLeast(box.y, 0);
    assert.isAtMost(box.x + box.width, 360);
    assert.isAtMost(box.y + box.height, 640);
    assert.isTrue(
      await popup.evaluate((node) =>
        [...node.children].some(
          (child) => child.scrollHeight > child.clientHeight,
        ),
      ),
    );
    await page.touchscreen.tap(350, box.y > 40 ? 5 : 635);
    await popup.waitFor({ state: "detached" });

    await button(page, "Price Any price").tap();
    const price = await page
      .getByRole("dialog", { name: "Price", exact: true })
      .boundingBox();
    assert.isAtLeast(price?.x ?? -1, 0);
    assert.isAtMost((price?.x ?? 0) + (price?.width ?? 999), 360);
  }, 60_000);
});
