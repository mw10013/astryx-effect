import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlServer from "effect/ui/html/HtmlServer";
import type * as View from "effect/ui/View";
import { chromium, type Locator, type Page } from "playwright";

import { Button } from "#astryx-effect/Button.ts";
import {
  InputGroup,
  type InputGroupMember,
  InputGroupText,
} from "#astryx-effect/InputGroup.ts";
import { NumberInput } from "#astryx-effect/NumberInput.ts";
import { Selector } from "#astryx-effect/Selector.ts";
import { TextInput } from "#astryx-effect/TextInput.ts";

/** A group described "Before tax", its members handed the group, as the server renders it. */
const render = (
  label: string,
  disabled: boolean,
  members: (
    h: Html.H<never>,
    group: InputGroupMember,
  ) => View.Children<never, never>,
) =>
  HtmlServer.renderToHtml(
    Html.component({
      name: "Host",
      model: Schema.Struct({}),
      message: Schema.Never,
    }).make({
      init: () => ({}),
      update: ($) => $.model,
      view: (h) =>
        InputGroup(
          h,
          { label, description: "Before tax", props: { disabled } },
          (group) => members(h, group),
        ),
    }),
    {},
  ).pipe(
    Effect.map(({ failures, html }) => {
      assert.deepStrictEqual(failures, []);
      return html;
    }),
  );

/** A price group: a text addon, a `TextInput` and a `Button`. */
const price = (disabled: boolean) =>
  render("Price", disabled, (h, group) => [
    InputGroupText(h, { children: "$" }),
    TextInput(h, {
      label: "Amount",
      props: { value: "24.00" },
      inputGroup: group,
    }),
    Button(h, { label: "Apply", inputGroup: group }),
  ]);

/** A filter group: a `Selector`, a `NumberInput` and a `Button`. */
const filter = (disabled: boolean) =>
  render("Filter", disabled, (h, group) => [
    Selector(h, {
      label: "Status",
      props: {
        items: [
          { value: "open", label: "Open" },
          { value: "closed", label: "Closed" },
        ],
        value: "open",
      },
      inputGroup: group,
    }),
    NumberInput(h, {
      label: "Limit",
      props: { value: 20 },
      inputGroup: group,
    }),
    Button(h, { label: "Apply", inputGroup: group }),
  ]);

/** The text of the elements a control's `aria-describedby` names. */
const describedBy = (control: Locator) =>
  control.evaluate((element) =>
    (element.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.querySelector(`#${id}`)?.textContent)
      .join(" "),
  );

/**
 * What a screen reader hears of the group named `group` and of each input
 * `inputs` finds by its name: its description and whether it is disabled.
 */
const read = async (
  html: string,
  group: string,
  inputs: (page: Page) => readonly Locator[],
) => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html);
    const heard = [];
    for (const input of inputs(page)) {
      heard.push({
        description: await describedBy(input),
        disabled: await input.isDisabled(),
      });
    }
    return {
      group: await page.getByRole("group", { name: group }).count(),
      inputs: heard,
      buttonDisabled: await page
        .getByRole("button", { name: "Apply" })
        .isDisabled(),
    };
  } finally {
    await browser.close();
  }
};

const priceInputs = (page: Page) => [
  page.getByRole("textbox", { name: "Price Amount", exact: true }),
];

const filterInputs = (page: Page) => [
  page.getByRole("combobox", { name: "Filter Status", exact: true }),
  page.getByRole("textbox", { name: "Filter Limit", exact: true }),
];

const heard = (disabled: boolean) => ({
  description: "Before tax",
  disabled,
});

describe("InputGroup", () => {
  it.effect(
    "names its input by both labels and points it at the description",
    () =>
      Effect.gen(function* () {
        const html = yield* price(false);
        const result = yield* Effect.promise(() =>
          read(html, "Price", priceInputs),
        );
        assert.deepStrictEqual(result, {
          group: 1,
          inputs: [heard(false)],
          buttonDisabled: false,
        });
      }),
    60_000,
  );

  it.effect(
    "disables its input and its button",
    () =>
      Effect.gen(function* () {
        const html = yield* price(true);
        const result = yield* Effect.promise(() =>
          read(html, "Price", priceInputs),
        );
        assert.deepStrictEqual(result, {
          group: 1,
          inputs: [heard(true)],
          buttonDisabled: true,
        });
      }),
    60_000,
  );

  it.effect(
    "names a joined Selector and NumberInput by both labels and points them at the description",
    () =>
      Effect.gen(function* () {
        const html = yield* filter(false);
        const result = yield* Effect.promise(() =>
          read(html, "Filter", filterInputs),
        );
        assert.deepStrictEqual(result, {
          group: 1,
          inputs: [heard(false), heard(false)],
          buttonDisabled: false,
        });
      }),
    60_000,
  );

  it.effect(
    "disables a joined Selector, NumberInput and Button",
    () =>
      Effect.gen(function* () {
        const html = yield* filter(true);
        const result = yield* Effect.promise(() =>
          read(html, "Filter", filterInputs),
        );
        assert.deepStrictEqual(result, {
          group: 1,
          inputs: [heard(true), heard(true)],
          buttonDisabled: true,
        });
      }),
    60_000,
  );
});
