import { assert, describe, it } from "@effect/vitest";
import { chromium, firefox, webkit } from "playwright";

import { clientPages } from "./browser.ts";

for (const engine of [chromium, webkit, firefox]) {
  describe(engine.name(), () => {
    const newPage = clientPages("popup-motion", engine);
    it("aims the dialog at its opener", async () => {
      const page = await newPage();
      page.setDefaultTimeout(5000);
      await page.goto("/?dialog");
      await page.getByText("Trash folder", { exact: true }).click();
      const direction = await page
        .getByRole("dialog")
        .evaluate((node) =>
          ["x", "y"].map((axis) =>
            Number(
              getComputedStyle(node)
                .getPropertyValue(`--dialog-dir-${axis}`)
                .replace("px", ""),
            ),
          ),
        );
      assert.isTrue(direction.every((n) => n < 0));
      assert.closeTo(Math.hypot(...direction), 16, 1);
    }, 30_000);
    it.each([
      ["rail", "Collapse sidebar", "Expand sidebar", "width"],
      ["nested", "Personal", "Personal", "height"],
      ["popover", "Prompt library", "Escape", "scale"],
    ] as const)(
      "transitions the %s in both directions",
      async (example, open, close, property) => {
        const page = await newPage({
          hasTouch: true,
          reducedMotion: "no-preference",
        });
        page.setDefaultTimeout(5000);
        await page.goto(`/?${example}`);
        await page.evaluate(() => {
          document.addEventListener("transitionend", (event) => {
            document.body.dataset[event.propertyName] = String(
              Number(document.body.dataset[event.propertyName] ?? 0) + 1,
            );
          });
        });
        const press = async (name: string) =>
          name === "Escape"
            ? page.keyboard.press(name)
            : page.getByRole("button", { name }).first().press("Enter");
        await press(open);
        const wait = (count: number) =>
          page.waitForFunction(
            ({ property, count }) =>
              Number(document.body.dataset[property]) >= count,
            { property, count },
            { timeout: 3000 },
          );
        await wait(1);
        await press(close);
        await wait(2);
        await page.emulateMedia({ reducedMotion: "reduce" });
        await press(open);
        await page.waitForTimeout(550);
        if (example === "popover") {
          await page.evaluate(() => {
            document.addEventListener("transitionstart", (event) => {
              if (
                event.propertyName === "opacity" &&
                event.target instanceof HTMLElement &&
                Object.hasOwn(event.target.dataset, "endingStyle")
              ) {
                document.body.dataset.exitScale = getComputedStyle(
                  event.target,
                ).scale;
              }
            });
          });
        }
        await press(close);
        await page.waitForTimeout(550);
        if (example === "popover") {
          assert.include(
            ["none", "1"],
            await page.locator("body").getAttribute("data-exit-scale"),
          );
        }
        assert.equal(
          await page.locator("body").getAttribute(`data-${property}`),
          "2",
        );
      },
      30_000,
    );
  });
}
