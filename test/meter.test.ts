import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("meter");

describe("Meter", () => {
  it.each(["accent", "success", "warning", "error", "neutral"])(
    "draws ProgressBar's row, track, fill and mark: %s",
    async (variant) => {
      const page = await newPage({ reducedMotion: "reduce" });
      await page.goto(`/?variant=${variant}`);
      const sections = page.locator("section");
      await sections.last().waitFor();
      const drawn = await sections.evaluateAll((all) =>
        all.map((section) => {
          const top = section.getBoundingClientRect().top;
          return Array.from(
            section.querySelectorAll("[class*=astryx-progress-bar], span"),
            (element) => {
              const { x, y, width, height } = element.getBoundingClientRect();
              const { color, backgroundColor, font } =
                getComputedStyle(element);
              return {
                box: [x, y - top, width, height],
                text: element.textContent,
                color,
                backgroundColor,
                font,
              };
            },
          );
        }),
      );
      const [meter = [], progress = []] = drawn;
      assert.isAbove(meter.length, 5);
      assert.deepStrictEqual(meter, progress);
    },
    60_000,
  );

  it("is a named meter that says its value", async () => {
    const page = await newPage();
    await page.goto("/");
    const meter = page.getByRole("meter", { name: "Storage" });
    assert.strictEqual(await meter.getAttribute("aria-valuenow"), "12");
    assert.strictEqual(
      await meter.getAttribute("aria-valuetext"),
      "12 of 16 GB",
    );
  }, 60_000);
});
