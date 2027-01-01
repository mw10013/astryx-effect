import { assert, describe, it } from "@effect/vitest";
import { type Page, webkit } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("list-input");
const newWebKitPage = clientPages("list-input", webkit);

const open = async (hash = "", options = {}, createPage = newPage) => {
  const page = await createPage(options);
  await page.goto(`/${hash}`);
  await page.getByRole("group", { name: "Guests" }).waitFor();
  return page;
};

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

const field = (page: Page, name: string) =>
  page.getByRole("textbox", { name, exact: true });

const guestsAre = (page: Page, names: string) =>
  page
    .locator("output#guests")
    .getByText(names, { exact: true })
    .waitFor({ timeout: 5000 });

const says = (page: Page, text: string) =>
  page
    .getByRole("status")
    .filter({ hasText: text })
    .waitFor({ state: "attached", timeout: 5000 });

const hasFocus = (page: Page, locator: ReturnType<typeof button>) =>
  locator
    .and(page.locator(":focus"))
    .waitFor({ state: "attached", timeout: 5000 });

const boxOf = async (locator: ReturnType<typeof button>) => {
  const box = await locator.boundingBox();
  assert.isNotNull(box);
  return box;
};

const opacityAround = (locator: ReturnType<typeof button>) =>
  locator.evaluate((element) => {
    let opacity = 1;
    for (
      let at: Element | null = element;
      at !== null && at.tagName !== "LI";
      at = at.parentElement
    )
      opacity *= Number(getComputedStyle(at).opacity);
    return opacity;
  });

describe("ListInput", () => {
  it("adds a record, says so and takes the user to its first field", async () => {
    const page = await open();
    const add = button(page, "Add guest");
    await add.focus();
    await page.keyboard.press("Enter");
    await says(page, "Added guest 4.");
    await hasFocus(page, field(page, "Name, guest 4 of 4"));
    await page.keyboard.type("Edsger");
    await guestsAre(page, "Ada Alan Grace Edsger");
    await add.click();
    await hasFocus(page, field(page, "Name, guest 5 of 5"));
    assert.isTrue(await add.isDisabled());
  }, 60_000);

  it("removes a record and leaves the focus on the one in its place", async () => {
    const page = await open();
    await button(page, "Remove guest 1").focus();
    await page.keyboard.press("Enter");
    await guestsAre(page, "Alan Grace");
    await says(page, "Removed guest 1.");
    await hasFocus(page, button(page, "Remove guest 1"));

    const spoken = page.getByRole("status").getByText("Removed guest 1.");
    const first = await spoken.elementHandle();
    await page.keyboard.press("Enter");
    await guestsAre(page, "Grace");
    await page.waitForFunction((node) => !node?.isConnected, first);
    await says(page, "Removed guest 1.");

    await hasFocus(page, button(page, "Remove guest 1"));
    await page.keyboard.press("Enter");
    await hasFocus(page, button(page, "Add guest"));
    await page.getByText("No guest added yet").waitFor();
    await page.getByText("Add at least one guest").waitFor();
  }, 60_000);

  it("names the group, the records' fields and what is wrong with them", async () => {
    const page = await open();
    const described = (locator: ReturnType<typeof button>) =>
      locator.evaluate((element) =>
        (element.getAttribute("aria-describedby") ?? "")
          .split(" ")
          .map((id) => document.querySelector(`[id="${id}"]`)?.textContent)
          .join(" "),
      );
    assert.strictEqual(
      await described(page.getByRole("group", { name: "Guests" })),
      "Everyone on the invitation.",
    );
    assert.strictEqual(
      await described(page.getByRole("listitem").nth(1)),
      "Alan has not replied.",
    );
    assert.strictEqual(await page.getByRole("listitem").count(), 3);

    const name = field(page, "Name, guest 3 of 3");
    const remove = button(page, "Remove guest 3");
    await name.fill("?");
    await page.getByText("Enter a name").waitFor();
    const [at, controlsAt] = [await boxOf(name), await boxOf(remove)];
    assert.closeTo(
      at.y + at.height / 2,
      controlsAt.y + controlsAt.height / 2,
      1,
    );
    assert.strictEqual(await name.inputValue(), "?");
  }, 60_000);

  it("moves a record by key and by drag, with its fields", async () => {
    const page = await open();
    await button(page, "Reorder guest 1").focus();
    await page.keyboard.press("Enter");
    await says(page, "Picked up guest 1, position 1 of 3.");
    await page.keyboard.press("ArrowDown");
    await says(page, "guest 1, position 2 of 3");
    await page.keyboard.press("Enter");
    await guestsAre(page, "Alan Ada Grace");
    await hasFocus(page, button(page, "Reorder guest 2"));

    const name = await field(page, "Name, guest 3 of 3").elementHandle();
    const from = await boxOf(button(page, "Reorder guest 3"));
    const to = await boxOf(field(page, "Name"));
    const x = from.x + from.width / 2;
    await page.mouse.move(x, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, to.y + 40, { steps: 5 });
    const dragged = await name?.boundingBox();
    assert.isBelow(dragged?.y ?? Infinity, from.y - 40);
    await page.mouse.move(x, to.y + 4, { steps: 5 });
    await page.mouse.up();
    await guestsAre(page, "Grace Alan Ada");
    assert.isTrue(await name?.evaluate((element) => element.isConnected));
  }, 60_000);

  it("shows a record's controls on hover and focus, and to a finger", async () => {
    const page = await open("#start");
    for (const name of ["Remove guest 2", "Reorder guest 2"]) {
      const control = button(page, name);
      await page.mouse.move(0, 0);
      await page.waitForTimeout(300);
      assert.strictEqual(await opacityAround(control), 0);
      await field(page, "Name, guest 2 of 3").hover();
      await page.waitForTimeout(300);
      assert.strictEqual(await opacityAround(control), 1);
      await page.mouse.move(0, 0);
      await control.focus();
      await page.waitForTimeout(300);
      assert.strictEqual(await opacityAround(control), 1);
      await button(page, "Elsewhere").focus();
    }

    const touch = await open("#start", {
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 800 },
    });
    const handle = button(touch, "Reorder guest 2");
    assert.strictEqual(await opacityAround(handle), 1);
    assert.strictEqual(await opacityAround(button(touch, "Remove guest 2")), 1);
    const grip = await boxOf(handle);
    const name = await boxOf(field(touch, "Name, guest 2 of 3"));
    assert.isAtMost(grip.x + grip.width, name.x);
    assert.isAtLeast(grip.x, 0);
    const width = await touch.evaluate(
      () => document.documentElement.scrollWidth,
    );
    assert.isAtMost(width, 390);
  }, 60_000);

  it("keeps Add under the pointer that pressed it", async () => {
    const page = await open("#tall", {
      viewport: { width: 900, height: 700 },
    });
    const add = button(page, "Add guest");
    await add.scrollIntoViewIfNeeded();
    const before = await boxOf(add);
    await page.mouse.move(before.x + 20, before.y + before.height / 2);
    for (const count of [4, 5, 6]) {
      await page.mouse.down();
      await page.mouse.up();
      await hasFocus(
        page,
        field(page, `Name, guest ${String(count)} of ${String(count)}`),
      );
      const after = await boxOf(add);
      assert.closeTo(after.y, before.y, 1);
    }
  }, 60_000);

  it("waits for a slow record, unless the user has gone elsewhere", async () => {
    const page = await open("#saves");
    const add = button(page, "Add guest");
    await add.focus();
    await page.keyboard.press("Enter");
    await page.locator('[aria-busy="true"]').first().waitFor();
    assert.isTrue(await field(page, "Name").isDisabled());
    const outside = button(page, "Elsewhere");
    await outside.dispatchEvent("pointerdown", { pointerType: "touch" });
    await outside.dispatchEvent("pointercancel", { pointerType: "touch" });
    await guestsAre(page, "Ada Alan Grace (new)");
    await says(page, "Added guest 4.");
    await hasFocus(page, field(page, "Name, guest 4 of 4"));

    await add.focus();
    await page.keyboard.press("Enter");
    await button(page, "Elsewhere").focus();
    await guestsAre(page, "Ada Alan Grace (new) (new)");
    await page.waitForTimeout(300);
    assert.strictEqual(await page.getByText("Added guest 5.").count(), 0);
    await hasFocus(page, button(page, "Elsewhere"));
  }, 60_000);

  it("says each change a slow caller makes", async () => {
    const page = await open("#slow");
    const heard = await page.evaluateHandle(() => {
      const texts: string[] = [];
      for (const status of document.querySelectorAll('[role="status"]'))
        new MutationObserver(() => {
          texts.push(status.textContent);
        }).observe(status, { childList: true, subtree: true });
      return texts;
    });
    const add = button(page, "Add guest");
    await add.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await button(page, "Remove guest 1").focus();
    await page.keyboard.press("Enter");
    await guestsAre(page, "Alan Grace");
    await guestsAre(page, "Alan Grace (new) (new)");
    await says(page, "Added guest 4.");
    assert.deepStrictEqual(await heard.jsonValue(), [
      "Removed guest 1.",
      "Added guest 3.",
      "Added guest 4.",
    ]);
  }, 60_000);

  it("drops a refused Add when a WebKit click leaves the list without moving focus", async () => {
    const page = await open("#refuse", {}, newWebKitPage);
    await button(page, "Add guest").click();
    await button(page, "Later last").click();
    await guestsAre(page, "Ada Alan Grace Other");
    await page.waitForTimeout(300);
    assert.strictEqual(await page.getByText("Added guest").count(), 0);
  }, 60_000);

  it("takes no other record for the answer to a refused Add", async () => {
    const page = await open("#refuse");
    const add = button(page, "Add guest");
    await button(page, "Later first").click();
    await add.focus();
    await page.keyboard.press("Enter");
    await guestsAre(page, "Other Ada Alan Grace");
    await page.waitForTimeout(300);
    assert.strictEqual(await page.getByText("Added guest").count(), 0);
    await hasFocus(page, add);

    const left = await open("#refuse");
    await button(left, "Add guest").click();
    await button(left, "Later last").click();
    await guestsAre(left, "Ada Alan Grace Other");
    await left.waitForTimeout(300);
    assert.strictEqual(await left.getByText("Added guest").count(), 0);
    await hasFocus(left, button(left, "Later last"));
  }, 60_000);

  it("keeps two lists with the same keys apart", async () => {
    const page = await open("#two");
    const ids = await page.evaluate(() =>
      Array.from(document.querySelectorAll("[id]"), ({ id }) => id),
    );
    assert.strictEqual(new Set(ids).size, ids.length);
    const described = (locator: ReturnType<typeof button>) =>
      locator.evaluate((element) =>
        (element.getAttribute("aria-describedby") ?? "")
          .split(" ")
          .map((id) => document.querySelector(`[id="${id}"]`)?.textContent)
          .join(" "),
      );
    const alan = page
      .getByRole("group", { name: "Hosts" })
      .getByRole("listitem")
      .nth(1);
    assert.strictEqual(await described(alan), "Alan can't host.");
    assert.strictEqual(await alan.getAttribute("aria-invalid"), "true");
    assert.strictEqual(await described(field(page, "Host name")), "Ask Ada");
    assert.strictEqual(await described(field(page, "Name")), "Check Ada");
  }, 60_000);

  it("changes and says nothing when refused or disabled", async () => {
    const refusing = await open("#refuse");
    await button(refusing, "Add guest").click();
    await refusing.waitForTimeout(300);
    await guestsAre(refusing, "Ada Alan Grace");
    assert.strictEqual(await refusing.getByText("Added guest").count(), 0);

    const page = await open("#disabled");
    assert.isTrue(await button(page, "Add guest").isDisabled());
    assert.isTrue(await field(page, "Name").isDisabled());
    await button(page, "Remove guest 1").focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await page
      .getByText("Remove is unavailable while the list is disabled")
      .first()
      .waitFor();
    await page.keyboard.press("Enter");
    await guestsAre(page, "Ada Alan Grace");
  }, 60_000);
});
