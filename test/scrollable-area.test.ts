import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("scrollable-area");

describe("ScrollableArea", () => {
  it("joins the tab order only while it overflows, and scrolls by key and by its thumb", async () => {
    const page = await newPage();
    await page.goto("/");
    const long = page.getByRole("group", { name: "Long" });
    await long.waitFor();

    // Tab goes from the button into the long area, past the short one.
    await page.getByRole("button", { name: "Before" }).focus();
    await page.keyboard.press("Tab");
    assert.isTrue(
      await long.evaluate((element) => element === document.activeElement),
    );
    await page.keyboard.press("Tab");
    assert.isTrue(
      await page
        .getByRole("button", { name: "After" })
        .evaluate((element) => element === document.activeElement),
    );

    // The arrow keys scroll the focused area.
    await long.focus();
    await page.keyboard.press("PageDown");
    await page.waitForFunction(
      () => (document.querySelector('[aria-label="Long"]')?.scrollTop ?? 0) > 0,
    );

    // Dragging the thumb to the track's end scrolls to the end.
    await long.evaluate((element) => {
      element.scrollTop = 0;
    });
    const thumb = page.locator("[data-scroll-area-thumb-y]").first();
    const box = await thumb.boundingBox();
    assert.isNotNull(box);
    if (box !== null) {
      await page.mouse.move(box.x + box.width / 2, box.y + 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, box.y + 200, {
        steps: 5,
      });
      await page.mouse.up();
    }
    const atEnd = await long.evaluate(
      (element) =>
        element.scrollTop + element.clientHeight >= element.scrollHeight - 1,
    );
    assert.isTrue(atEnd);
  }, 60_000);
});
