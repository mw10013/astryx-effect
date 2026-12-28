import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { chromium } from "playwright";

import { FormLayout, type FormOptionality } from "#astryx-effect/FormLayout.ts";
import { Selector } from "#astryx-effect/Selector.ts";
import { Switch } from "#astryx-effect/Switch.ts";
import { TextInput } from "#astryx-effect/TextInput.ts";

import { renderView } from "./view.ts";

/** An inventory form, its fields handed the layout, as the server renders it. */
const render = (defaultOptionality: FormOptionality) =>
  renderView((h) =>
    FormLayout(h, { defaultOptionality }, (layout) => [
      TextInput(h, {
        key: "name",
        label: "Name",
        props: { value: "" },
        formLayout: layout,
      }),
      TextInput(h, {
        key: "sku",
        label: "SKU",
        isRequired: true,
        props: { value: "" },
        formLayout: layout,
      }),
      TextInput(h, {
        key: "notes",
        label: "Notes",
        isOptional: true,
        props: { value: "" },
        formLayout: layout,
      }),
      Selector(h, {
        key: "category",
        label: "Category",
        props: { items: [{ value: "tops", label: "Tops" }], value: null },
        formLayout: layout,
      }),
      Switch(h, {
        key: "stock",
        label: "Track stock",
        props: { checked: false },
        formLayout: layout,
      }),
    ]),
  );

/**
 * What a screen reader hears of each field: its role and name, the name
 * holding the label's marker, and whether it is required.
 */
const read = async (html: string) => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html);
    const controls = await page
      .getByRole("textbox")
      .or(page.getByRole("combobox"))
      .or(page.getByRole("switch"))
      .all();
    return await Promise.all(
      controls.map(async (control) => {
        const [heard, isRequired] = await Promise.all([
          control.ariaSnapshot(),
          control.evaluate(
            (element) =>
              element.getAttribute("aria-required") === "true" ||
              element.hasAttribute("required"),
          ),
        ]);
        return `${heard.replace(/^- /u, "")}${isRequired ? " required" : ""}`;
      }),
    );
  } finally {
    await browser.close();
  }
};

const hear = (defaultOptionality: FormOptionality) =>
  render(defaultOptionality).pipe(
    Effect.flatMap((html) => Effect.promise(() => read(html))),
  );

describe("FormLayout", () => {
  it.effect("marks only the required field in a form of optional ones", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* hear("optional"), [
        'textbox "Name"',
        'textbox "SKURequired" required',
        'textbox "Notes"',
        'combobox "Category": Select…',
        'switch "Track stock"',
      ]);
    }),
  );

  it.effect(
    "marks only the optional field in a form of required ones, and requires the rest but the switch",
    () =>
      Effect.gen(function* () {
        assert.deepStrictEqual(yield* hear("required"), [
          'textbox "Name" required',
          'textbox "SKU" required',
          'textbox "NotesOptional"',
          'combobox "Category": Select… required',
          'switch "Track stock"',
        ]);
      }),
  );
});
