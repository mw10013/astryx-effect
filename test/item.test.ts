import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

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
