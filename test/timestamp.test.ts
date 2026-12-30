import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("timestamp");

const FULL_DATE = "February 19, 2026 at 5:00:00 PM UTC";

describe("Timestamp", () => {
  it("opens its card with the full date on hover and on keyboard focus, and copies it", async () => {
    const page = await newPage({
      timezoneId: "UTC",
      permissions: ["clipboard-read", "clipboard-write"],
    });
    await page.goto("/");
    const time = page.getByText("2 hours ago", { exact: true });
    await time.waitFor();
    const region = page.getByRole("status");
    assert.equal(await region.textContent(), "");
    const fullDate = page.getByText(FULL_DATE, { exact: true });
    assert.isFalse(await fullDate.isVisible());

    await time.hover();
    await fullDate.waitFor({ state: "visible" });
    await page.mouse.move(0, 0);
    await fullDate.waitFor({ state: "hidden" });

    // From the keyboard: Tab from the button before it lands on the time.
    await page.getByRole("button", { name: "Before" }).focus();
    await page.keyboard.press("Tab");
    assert.isTrue(
      await page.evaluate(
        () => document.activeElement?.querySelector("time") !== null,
      ),
      "focus isn't on the timestamp",
    );
    await fullDate.waitFor({ state: "visible" });

    // The next Tab reaches the card's copy button, which copies the date.
    await page.keyboard.press("Tab");
    const copy = page.getByRole("button", { name: `Copy ${FULL_DATE}` });
    assert.isTrue(await copy.evaluate((el) => el === document.activeElement));
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Copied" }).waitFor();
    await region.getByText("Copied", { exact: true }).waitFor();
    assert.strictEqual(
      await page.evaluate(() => navigator.clipboard.readText()),
      FULL_DATE,
    );
  }, 60_000);
});
