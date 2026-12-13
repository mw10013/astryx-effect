import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlServer from "effect/ui/html/HtmlServer";
import { chromium } from "playwright";

import { Button } from "#astryx-effect/Button.ts";
import { InputGroup, InputGroupText } from "#astryx-effect/InputGroup.ts";
import { TextInput } from "#astryx-effect/TextInput.ts";

/** A price group, its members handed the group, as the server renders it. */
const render = (disabled: boolean) =>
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
          { label: "Price", description: "Before tax", props: { disabled } },
          (group) => [
            InputGroupText(h, { children: "$" }),
            TextInput(h, {
              label: "Amount",
              props: { value: "24.00" },
              inputGroup: group,
            }),
            Button(h, { label: "Apply", inputGroup: group }),
          ],
        ),
    }),
    {},
  ).pipe(
    Effect.map(({ failures, html }) => {
      assert.deepStrictEqual(failures, []);
      return html;
    }),
  );

/** What a screen reader hears of the group's input and button. */
const read = async (html: string) => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html);
    const input = page.getByRole("textbox", {
      name: "Price Amount",
      exact: true,
    });
    return {
      group: await page.getByRole("group", { name: "Price" }).count(),
      inputDisabled: await input.isDisabled(),
      description: await input.evaluate((element) =>
        (element.getAttribute("aria-describedby") ?? "")
          .split(" ")
          .map((id) => document.querySelector(`#${id}`)?.textContent)
          .join(" "),
      ),
      buttonDisabled: await page
        .getByRole("button", { name: "Apply" })
        .isDisabled(),
    };
  } finally {
    await browser.close();
  }
};

describe("InputGroup", () => {
  it.effect(
    "names its input by both labels and points it at the description",
    () =>
      Effect.gen(function* () {
        const html = yield* render(false);
        const heard = yield* Effect.promise(() => read(html));
        assert.deepStrictEqual(heard, {
          group: 1,
          inputDisabled: false,
          description: "Before tax",
          buttonDisabled: false,
        });
      }),
    60_000,
  );

  it.effect(
    "disables its input and its button",
    () =>
      Effect.gen(function* () {
        const html = yield* render(true);
        const heard = yield* Effect.promise(() => read(html));
        assert.deepStrictEqual(heard, {
          group: 1,
          inputDisabled: true,
          description: "Before tax",
          buttonDisabled: true,
        });
      }),
    60_000,
  );
});
