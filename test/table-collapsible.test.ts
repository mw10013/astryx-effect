import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("table-collapsible");

describe("Connected accounts", () => {
  it("shares the pointed day across a group's charts, not with other groups", async () => {
    const page = await newPage({ viewport: { width: 1200, height: 1000 } });
    await page.goto("/");
    for (const name of ["Operating", "Payroll", "Corporate — Travel"])
      await page.getByRole("button", { name: `Expand ${name}` }).click();
    const charts = page.getByRole("img", { name: /^Chart of/u });
    await charts.nth(2).waitFor();
    await page.waitForTimeout(400);
    await charts.first().hover();
    const cards = page.getByRole("tooltip");
    await cards.nth(1).waitFor();
    const days = async () =>
      (await cards.allInnerTexts()).map((text) => text.split("\n")[0]);
    const [day, ...others] = await days();
    assert.deepStrictEqual(others, [day], "one day, in the group's two charts");
    await page.mouse.move(5, 5);
    await cards.first().waitFor({ state: "detached" });

    await charts.first().focus();
    await page.keyboard.press("Home");
    await cards.nth(1).waitFor();
    assert.deepStrictEqual(await days(), ["Jan 1", "Jan 1"]);
    await page.close();
  }, 60_000);

  it("lets go of the shared day when the pointed chart closes", async () => {
    const page = await newPage({ viewport: { width: 1200, height: 1000 } });
    await page.goto("/");
    for (const name of ["Operating", "Payroll"])
      await page.getByRole("button", { name: `Expand ${name}` }).click();
    const cards = page.getByRole("tooltip");
    const payroll = page.getByRole("group", { name: "Payroll" });
    await payroll.getByRole("img", { name: /^Chart of/u }).hover();
    await cards.nth(1).waitFor();
    const collapse = page.getByRole("button", { name: "Collapse Payroll" });
    await collapse.focus();
    await collapse.press("Enter");
    await payroll.waitFor({ state: "detached" });
    await cards.first().waitFor({ state: "detached" });
    await page.close();
  }, 60_000);

  it("sorts one table and keeps its open rows, by the range's change", async () => {
    const page = await newPage({ viewport: { width: 1200, height: 1000 } });
    await page.goto("/");
    const bank = page.getByRole("table", { name: "Bank accounts" });
    const names = () =>
      bank.locator("tbody tr td:nth-child(2) span:first-child").allInnerTexts();
    const before = await names();
    await bank.getByRole("button", { name: "Expand Payroll" }).click();
    const open = bank.getByRole("group", { name: "Payroll" });
    await open.waitFor();
    await bank.getByRole("button", { name: "Change" }).click();
    await page.waitForTimeout(200);
    const ytd = await names();
    assert.notDeepEqual(ytd, before);
    assert.isTrue(await open.isVisible());
    await page.getByRole("radio", { name: "1W" }).click();
    await page.waitForTimeout(200);
    assert.notDeepEqual(await names(), ytd, "a new range sorts anew");
    await page.close();
  }, 60_000);

  it("opens and closes everything, and folds to two columns on a phone", async () => {
    const page = await newPage({ viewport: { width: 390, height: 800 } });
    await page.goto("/");
    await page.getByRole("button", { name: "Expand all" }).click();
    await page.getByRole("button", { name: "Collapse all" }).waitFor();
    assert.strictEqual(
      await page.getByRole("img", { name: /^Chart of/u }).count(),
      13,
    );
    assert.deepStrictEqual(
      await page
        .getByRole("table", { name: "Credit cards" })
        .locator("thead th")
        .allInnerTexts()
        .then((texts) => texts.map((text) => text.trim()).filter(Boolean)),
      ["Row expansion", "Card", "Balance"],
    );
    assert.isAtMost(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    await page.getByRole("button", { name: "Collapse all" }).click();
    await page
      .getByRole("table", { name: "Credit cards" })
      .waitFor({ state: "hidden" });
    await page.close();
  }, 60_000);
});
