import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("field-status");

const FIELDS = {
  "text-input": 0,
  "text-area": 0,
  "number-input": 2,
  selector: 0,
  "multi-selector": 1,
  typeahead: 1,
  tokenizer: 2,
};

it("rings a status field while its editor has focus, not its other buttons", async () => {
  const page = await newPage({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const [name, buttons] of Object.entries(FIELDS)) {
    const box = page.locator(`.astryx-${name}`);
    await box.waitFor();
    const rings = await box.evaluate((element) => {
      const isRinged = (control: HTMLElement) => {
        control.focus();
        return (
          document.activeElement === control &&
          getComputedStyle(element).boxShadow !== "none"
        );
      };
      const controls = [
        element as HTMLElement,
        ...element.querySelectorAll<HTMLElement>("input, textarea, button"),
      ].filter(
        (control) =>
          control.matches("input, textarea, button") &&
          control.closest("[popover]") === null &&
          control.getAttribute("aria-hidden") !== "true",
      );
      const isEditor = (control: HTMLElement) =>
        Object.hasOwn(control.dataset, "astryxFieldEditor");
      return {
        editor: controls.filter(isEditor).map(isRinged),
        other: controls.filter((control) => !isEditor(control)).map(isRinged),
      };
    });
    assert.deepStrictEqual(
      rings,
      { editor: [true], other: Array.from({ length: buttons }, () => false) },
      name,
    );
  }
}, 60_000);
