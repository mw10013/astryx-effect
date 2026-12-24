import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlServer from "effect/ui/html/HtmlServer";
import * as CheckboxGroup from "effect/ui/kit/CheckboxGroup";
import type * as View from "effect/ui/View";
import { chromium, type Page } from "playwright";

import { CheckboxInput } from "#astryx-effect/CheckboxInput.ts";
import { CheckboxList } from "#astryx-effect/CheckboxList.ts";

const open = Effect.fn("CheckboxTest.open")(function* (
  view: (h: Html.H<never>) => View.Input<never>,
) {
  const { failures, html } = yield* HtmlServer.renderToHtml(
    Html.component({
      name: "Host",
      model: Schema.Struct({}),
      message: Schema.Never,
    }).make({
      init: () => ({}),
      update: ($) => $.model,
      view: (h) => h.main.children(view(h)),
    }),
    {},
  );
  assert.deepStrictEqual(failures, []);
  const browser = yield* Effect.acquireRelease(
    Effect.promise(() => chromium.launch()),
    (launched) => Effect.promise(() => launched.close()),
  );
  const page = yield* Effect.promise(() => browser.newPage());
  yield* Effect.promise(() => page.setContent(html));
  return page;
});

const snapshot = (page: Page) =>
  Effect.promise(() => page.locator("main").ariaSnapshot());

describe("CheckboxInput", () => {
  it.effect("is ticked and disabled by the CheckboxGroup around it", () =>
    Effect.gen(function* () {
      const page = yield* open((h) =>
        CheckboxGroup.CheckboxGroup(h, {
          props: { value: ["email"], disabled: true },
          view: (group) =>
            group.root(h.div.attr("aria-label", "Channels")).children(
              CheckboxInput(h, {
                key: "email",
                label: "Email",
                props: { value: "email" },
              }),
              CheckboxInput(h, {
                key: "push",
                label: "Push",
                props: { value: "push" },
              }),
            ),
        }),
      );
      const aria = yield* snapshot(page);
      assert.include(aria, 'checkbox "Email" [checked] [disabled]');
      assert.include(aria, 'checkbox "Push" [disabled]');
    }),
  );
});

describe("CheckboxList", () => {
  it.effect(
    "names a row by its label and describes it by its description",
    () =>
      Effect.gen(function* () {
        const page = yield* open((h) =>
          CheckboxList(
            h,
            {
              label: "Channels",
              description: "Where we reach you",
              props: { value: ["email"], invalid: true },
              error: "Pick two",
            },
            [
              { value: "all", label: "All channels", parent: true },
              { value: "email", label: "Email", description: "A daily digest" },
              { value: "push", label: "Push", endContent: "Live" },
            ],
          ),
        );
        const checkbox = (name: string) =>
          page.getByRole("checkbox", { name, exact: true });
        const description = (name: string) =>
          Effect.promise(() =>
            checkbox(name).evaluate((element) =>
              (element.getAttribute("aria-describedby") ?? "")
                .split(" ")
                .map((id) => document.querySelector(`#${CSS.escape(id)}`))
                .map((node) => node?.textContent),
            ),
          );
        assert.include(yield* snapshot(page), "[checked=mixed]");
        assert.sameMembers(yield* description("Email"), [
          "A daily digest",
          "Where we reach you",
          "Pick two",
        ]);
        assert.sameMembers(yield* description("Push"), [
          "Where we reach you",
          "Pick two",
        ]);
      }),
  );
});
