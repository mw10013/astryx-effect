import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("table-comparison");

describe("Compare models", () => {
  it("ranks a row among the compared models as they change", async () => {
    const page = await newPage({ viewport: { width: 1280, height: 1000 } });
    await page.goto("/");
    const context = page.getByRole("row", { name: /^Context window/u });
    await context.getByRole("cell", { name: "1.05M tokens (best)" }).waitFor();

    const second = page.getByRole("combobox", { name: "Model 2" });
    await second.click();
    const taken = page.getByRole("option", { name: "Atlas 4 Flash" });
    await taken.waitFor();
    assert.strictEqual(await taken.getAttribute("aria-disabled"), "true");
    await page.getByRole("option", { name: "Kestrel V4 Lite" }).click();
    await context.getByRole("cell", { name: "1M tokens (best)" }).waitFor();

    await page.getByRole("switch", { name: "Highlight best" }).click();
    await context
      .getByRole("cell", { name: "1M tokens", exact: true })
      .waitFor();
    await page.close();
  }, 60_000);

  it("adds and removes columns, and never leaves fewer than two", async () => {
    const page = await newPage({ viewport: { width: 1280, height: 1000 } });
    await page.goto("/");
    const models = page.getByRole("combobox", { name: /^Model \d$/u });
    await models.nth(2).waitFor();
    await page.getByRole("button", { name: "Add model" }).click();
    await models.nth(3).waitFor();
    for (const left of [3, 2]) {
      await page.getByRole("button", { name: "Clear Model 1" }).click();
      await models.nth(left).waitFor({ state: "detached" });
    }
    assert.strictEqual(
      await page.getByRole("button", { name: /^Clear/u }).count(),
      0,
    );
    await page.close();
  }, 60_000);

  it("keeps the keyboard's place as columns come and go", async () => {
    const page = await newPage({ viewport: { width: 1280, height: 1000 } });
    await page.goto("/");
    const isFocused = (name: string) =>
      page.waitForFunction(
        (expected) =>
          (document.activeElement?.getAttribute("aria-label") ??
            document.activeElement?.textContent) === expected,
        name,
      );
    await page.getByRole("button", { name: "Clear Model 3" }).press("Enter");
    await isFocused("Add model");
    const models = page.getByRole("combobox", { name: /^Model \d$/u });
    for (const count of [3, 4, 5, 6, 7, 8]) {
      await page.keyboard.press("Enter");
      await models.nth(count - 1).waitFor();
    }
    const add = page.getByRole("button", { name: "Add model" });
    assert.strictEqual(await add.getAttribute("aria-disabled"), "true");
    await isFocused("Add model");
    await page.close();
  }, 60_000);

  it("reads the pointed day's uptime, and the average again after", async () => {
    const page = await newPage({ viewport: { width: 1280, height: 1000 } });
    await page.goto("/");
    const uptime = page
      .getByRole("row", { name: /^Uptime/u })
      .getByRole("cell")
      .nth(1);
    await uptime.getByText(/% average$/u).waitFor();
    await uptime.locator("[aria-hidden=true] > div").nth(4).hover();
    await uptime.getByText(/ · .*% · /u).waitFor();
    await page.mouse.move(2, 2);
    await uptime.getByText(/% average$/u).waitFor();
    await page.close();
  }, 60_000);

  it("keeps the criteria and group headings in place on a phone", async () => {
    const page = await newPage({ viewport: { width: 390, height: 800 } });
    await page.goto("/");
    const label = page.getByRole("cell", { name: "Provider" }).first();
    const heading = page.getByRole("heading", { name: "Overview" });
    const lefts = async () => [
      (await label.boundingBox())?.x,
      (await heading.boundingBox())?.x,
    ];
    await label.waitFor();
    await page.waitForTimeout(200);
    const before = await lefts();
    await page.locator("[data-table-viewport]").evaluate((viewport) => {
      viewport.scrollLeft = 300;
    });
    await page.waitForTimeout(200);
    assert.deepStrictEqual(await lefts(), before);
    await page.getByRole("button", { name: "Collapse group Overview" }).click();
    await label.waitFor({ state: "detached" });
    await page.close();
  }, 60_000);
});
