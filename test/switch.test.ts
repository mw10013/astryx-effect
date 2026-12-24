import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlServer from "effect/ui/html/HtmlServer";
import * as Fieldset from "effect/ui/kit/Fieldset";

import { Switch } from "#astryx-effect/Switch.ts";

const render = (disabled: { fieldset: boolean; field: boolean }) =>
  HtmlServer.renderToHtml(
    Html.component({
      name: "Host",
      model: Schema.Struct({}),
      message: Schema.Never,
    }).make({
      init: () => ({}),
      update: ($) => $.model,
      view: (h) =>
        Fieldset.Fieldset(h, {
          props: { disabled: disabled.fieldset },
          view: (fieldset) =>
            fieldset.root(h.fieldset).children(
              fieldset.legend(h.div).children("Stock"),
              Switch(h, {
                label: "Track stock",
                props: {
                  checked: false,
                  invalid: true,
                  disabled: disabled.field,
                },
                error: "Turn this on",
              }),
            ),
        }),
    }),
    {},
  ).pipe(Effect.map(({ html }) => html));

const classes = (html: string) => html.match(/class="[^"]*"/gu);

describe("Switch", () => {
  it.effect("looks disabled and hides its error in a disabled fieldset", () =>
    Effect.gen(function* () {
      const enabled = yield* render({ fieldset: false, field: false });
      const inFieldset = yield* render({ fieldset: true, field: false });
      const disabled = yield* render({ fieldset: false, field: true });
      assert.include(enabled, "Turn this on");
      assert.notInclude(inFieldset, "Turn this on");
      assert.notDeepEqual(classes(inFieldset), classes(enabled));
      assert.deepStrictEqual(classes(inFieldset), classes(disabled));
    }),
  );
});
