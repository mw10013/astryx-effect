import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";
import { touchOf } from "./touch.ts";

const newPage = clientPages("item");

describe("Item", () => {
  it("presses anywhere on the row but on a button in its end slot", async () => {
    const page = await newPage();
    await page.goto("/");
    const row = page.locator('[data-row="Ada"]');
    await row.click({ position: { x: 3, y: 3 } });
    await page.getByRole("button", { name: "Message Ada" }).click();
    await page.getByRole("button", { name: "Ada", exact: true }).press("Enter");
    await page
      .locator('[data-row="Grace"]')
      .click({ position: { x: 3, y: 3 }, force: true });
    await page
      .getByRole("button", { name: "Grace", exact: true })
      .press("Enter");
    // A last press to wait for, after which a disabled row's would have shown.
    await page.getByRole("button", { name: "Message Ada" }).click();
    await page
      .waitForFunction(
        () =>
          document
            .querySelector("output")
            ?.textContent.endsWith("Ada, message Ada"),
        undefined,
        { timeout: 5000 },
      )
      .catch(() => undefined);
    assert.strictEqual(
      await page.locator("output").textContent(),
      "Ada, message Ada, Ada, message Ada",
    );
  }, 60_000);
});

it("stretches list links under row padding but leaves sibling links independent", async () => {
  const page = await newPage();
  await page.goto("/");
  await page.getByRole("link", { name: "Settings" }).click();
  await page.waitForURL("**/#settings");
  await page
    .getByRole("listitem")
    .filter({ hasText: "Profile" })
    .click({ position: { x: 3, y: 3 } });
  await page.waitForURL("**/#profile");
  assert.isNull(
    await page.getByRole("link", { name: "Unavailable" }).getAttribute("href"),
  );
}, 60_000);

it("presses checkbox row padding without hijacking a nested action", async () => {
  const page = await newPage();
  await page.goto("/");
  await page.getByRole("button", { name: "Manage" }).click();
  const sms = page.getByRole("checkbox", { name: "SMS" });
  assert.isFalse(await sms.isChecked());
  await page
    .getByRole("listitem")
    .filter({ hasText: "SMS" })
    .click({ position: { x: 3, y: 3 } });
  assert.isTrue(await sms.isChecked());
  assert.isTrue(
    await page.getByRole("checkbox", { name: "Pager" }).isDisabled(),
  );
}, 60_000);

it("activates single controls from descriptions without changing their names", async () => {
  const page = await newPage();
  await page.goto("/");
  for (const [name, description] of [
    ["Name", "Shown publicly"],
    ["City", "Where you live"],
  ] as const) {
    await page.getByText(description, { exact: true }).click();
    assert.isTrue(
      await page
        .getByRole("textbox", { name, exact: true })
        .evaluate((node) => node === document.activeElement),
    );
  }
  await page.getByText("Once a week", { exact: true }).click();
  assert.isTrue(
    await page
      .getByRole("checkbox", { name: "Digest", exact: true })
      .isChecked(),
  );
  await page.getByText("Real-time notices", { exact: true }).click();
  assert.isTrue(
    await page.getByRole("switch", { name: "Alerts", exact: true }).isChecked(),
  );
}, 60_000);

it("keeps touch feedback on the checkbox row or its own action", async () => {
  const page = await newPage({ hasTouch: true });
  await page.goto("/");
  const touch = await touchOf(page);
  const sms = page.getByRole("checkbox", { name: "SMS" });
  const row = page.getByRole("listitem").filter({ has: sms });
  const manage = page.getByRole("button", { name: "Manage" });
  const pager = page.getByRole("checkbox", { name: "Pager" });
  for (const target of [manage, pager, sms]) {
    await target.scrollIntoViewIfNeeded();
    const rect = await target.boundingBox();
    assert.isNotNull(rect);
    await touch.down([rect.x + rect.width / 2, rect.y + rect.height / 2]);
    await page.waitForTimeout(200);
    const pressed = page.locator('[data-astryx-press="on"]');
    assert.strictEqual(await pressed.count(), target === pager ? 0 : 1);
    if (target !== pager)
      assert.strictEqual(
        await (target === sms ? row : manage).getAttribute("data-astryx-press"),
        "on",
      );
    await touch.up();
    assert.strictEqual(await sms.isChecked(), target === sms);
  }
}, 60_000);
