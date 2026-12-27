import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { chromium } from "playwright";

import { Button } from "#astryx-effect/Button.ts";
import { InputGroup, InputGroupText } from "#astryx-effect/InputGroup.ts";
import { NumberInput } from "#astryx-effect/NumberInput.ts";
import { Selector } from "#astryx-effect/Selector.ts";
import { TextInput } from "#astryx-effect/TextInput.ts";

import { renderView } from "./view.ts";

const render = (disabled: boolean) =>
  renderView((h) =>
    InputGroup(
      h,
      { label: "Price", description: "Before tax", props: { disabled } },
      (inputGroup) => [
        InputGroupText(h, { children: "$" }),
        TextInput(h, {
          label: "Amount",
          props: { value: "24.00" },
          inputGroup,
        }),
        Selector(h, {
          label: "Status",
          props: { items: [{ value: "open", label: "Open" }], value: "open" },
          inputGroup,
        }),
        NumberInput(h, { label: "Limit", props: { value: 20 }, inputGroup }),
        Button(h, { label: "Apply", inputGroup }),
      ],
    ),
  );

const read = async (html: string) => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html);
    const group = page.getByRole("group", { name: "Price" });
    const inputs = [
      group.getByRole("textbox", { name: "Price Amount", exact: true }),
      group.getByRole("combobox", { name: "Price Status", exact: true }),
      group.getByRole("textbox", { name: "Price Limit", exact: true }),
    ];
    return {
      descriptions: await Promise.all(
        inputs.map((input) =>
          input.evaluate((element) =>
            (element.getAttribute("aria-describedby") ?? "")
              .split(" ")
              .map((id) => document.querySelector(`#${id}`)?.textContent)
              .join(" "),
          ),
        ),
      ),
      disabled: await Promise.all(
        [...inputs, group.getByRole("button", { name: "Apply" })].map(
          (control) => control.isDisabled(),
        ),
      ),
    };
  } finally {
    await browser.close();
  }
};

describe("InputGroup", () => {
  it.effect.each([false, true])(
    "names and describes its inputs with its own label, and disables its members with it: %s",
    (disabled) =>
      Effect.gen(function* () {
        const html = yield* render(disabled);
        assert.deepStrictEqual(yield* Effect.promise(() => read(html)), {
          descriptions: ["Before tax", "Before tax", "Before tax"],
          disabled: [disabled, disabled, disabled, disabled],
        });
      }),
    60_000,
  );
});
