import { describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlLocator from "effect/ui/html/testing/HtmlLocator";
import * as HtmlPlay from "effect/ui/html/testing/HtmlPlay";
import * as TestHost from "effect/ui/testing/TestHost";
import * as UiSchema from "effect/ui/UiSchema";

import { TextInput } from "#astryx-effect/TextInput.ts";

const Message = UiSchema.TaggedEnum({ Changed: { value: Schema.String } });

const Name = Html.component({
  name: "Name",
  model: Schema.Struct({ value: Schema.String }),
  message: Message,
}).make({
  init: () => ({ value: "Alex" }),
  update: { Changed: ($, { value }) => $.evolve({ value }) },
  view: (h, { value }) =>
    TextInput(h, {
      label: "Name",
      hasClear: true,
      props: { value },
      onUpdate: ({ value: next }) => Message.Changed({ value: next }),
    }),
});

describe("TextInput", () => {
  it.effect("empties the field from its clear button and focuses it", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Name, {});
      const clear = HtmlLocator.role("button", { name: "Clear Name" });
      const input = HtmlLocator.role("textbox", { name: "Name" });
      yield* play.click(clear);
      yield* play.expect(input).toHaveValue("");
      yield* play.expect(input).toBeFocused();
      yield* play.expect(clear).toBeAbsent();
    }).pipe(Effect.provide(TestHost.layer())),
  );
});
