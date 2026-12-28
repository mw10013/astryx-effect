import { assert, describe, it } from "@effect/vitest";
import type { Locator } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("autocomplete");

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

describe("Autocomplete", () => {
  it.each([
    "size=sm",
    "size=md",
    "size=lg",
    "status=warning",
    "status=success",
    "invalid",
    "disabled",
  ])(
    "draws Typeahead's box, at rest and focused: %s",
    async (search) => {
      const page = await newPage({ reducedMotion: "reduce" });
      await page.goto(`/?${search}`);
      const own = page.locator(".astryx-autocomplete");
      const other = page.locator(".astryx-typeahead");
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

  it("draws Typeahead's popup and rows", async () => {
    const page = await newPage({ reducedMotion: "reduce" });
    await page.goto("/");
    const drawn = async (name: string) => {
      await page.getByRole("combobox", { name }).focus();
      await page.keyboard.press("ArrowDown");
      const option = page.getByRole("option", { name: "Paris" });
      await option.waitFor();
      await page.waitForFunction(() =>
        [...document.querySelectorAll(".astryx-typeahead-popup")].some(
          (popup) =>
            popup.checkVisibility() && getComputedStyle(popup).opacity === "1",
        ),
      );
      const styles = [
        await look(page.locator(".astryx-typeahead-popup:visible")),
        await look(option),
      ];
      await page.keyboard.press("Escape");
      await option.waitFor({ state: "hidden" });
      return styles;
    };
    assert.deepStrictEqual(await drawn("City"), await drawn("Town"));
  }, 60_000);

  it("keeps any typed text, takes a picked label, submits it and clears", async () => {
    const page = await newPage();
    await page.goto("/");
    const field = page.getByRole("combobox", { name: "City" });
    const output = (text: string) =>
      page.waitForFunction(
        (expected) =>
          document.querySelector("output")?.textContent === expected,
        text,
      );

    await field.pressSequentially("Oslo");
    await output("Oslo");
    await page.getByText("No results found").waitFor();
    await field.blur();
    assert.strictEqual(await field.inputValue(), "Oslo");

    await field.fill("par");
    await page.getByRole("option", { name: "Paris" }).click();
    await output("Paris");
    assert.strictEqual(
      await page.evaluate(() =>
        new FormData(document.querySelector("form") ?? undefined).get("city"),
      ),
      "Paris",
    );

    await page.getByRole("button", { name: "Clear City" }).click();
    await output("");
    assert.strictEqual(await field.inputValue(), "");
  }, 60_000);
});
