import { assert, describe, it } from "@effect/vitest";
import type { Locator } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("date-field");

const LOOK = [
  "backgroundColor",
  "borderColor",
  "borderRadius",
  "borderWidth",
  "boxShadow",
  "height",
  "opacity",
  "padding",
] as const;

const look = (box: Locator) =>
  box.evaluate((element, names) => {
    const style = getComputedStyle(element);
    return names.map((name) => style[name]);
  }, LOOK);

describe("DateField", () => {
  it.each([
    "size=sm",
    "size=md",
    "size=lg",
    "status=warning",
    "status=success",
    "invalid",
    "disabled",
  ])(
    "draws TextInput's box, at rest and focused: %s",
    async (search) => {
      const page = await newPage({ reducedMotion: "reduce" });
      await page.goto(`/?${search}`);
      const own = page.locator(".astryx-date-field");
      const other = page.locator(".astryx-text-input");
      await own.waitFor();
      assert.deepStrictEqual(await look(own), await look(other));
      if (search === "disabled") return;

      await other.locator("input").focus();
      const focused = await look(other);
      await own.locator("input").first().focus();
      assert.deepStrictEqual(await look(own), focused);
    },
    60_000,
  );

  it("shows the pattern, commits a typed date and submits it", async () => {
    const page = await newPage({ locale: "de-DE" });
    await page.goto("/");
    const field = page.getByRole("textbox", { name: "Birth date" });
    assert.strictEqual(await field.getAttribute("placeholder"), "mm/dd/yyyy");
    await field.fill("4/12/1990");
    await field.press("Tab");
    await page.waitForFunction(
      () => document.querySelector("output")?.textContent === "1990-04-12",
    );
    assert.strictEqual(await field.inputValue(), "04/12/1990");
    assert.strictEqual(
      await page.evaluate(() =>
        new FormData(document.querySelector("form") ?? undefined).get(
          "birth-date",
        ),
      ),
      "1990-04-12",
    );
  }, 60_000);
});
