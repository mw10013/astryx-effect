import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as Renderer from "effect/ui/Renderer";
import * as UiSchema from "effect/ui/UiSchema";

const Target = Renderer.ref("AstryxClearFocus.target");

/**
 * A field whose clear button goes away with the value: a press on `clear`
 * moves focus to `target`. Each field takes its own `name`, since siblings of
 * one name need keys.
 */
export const makeClearFocus = (name: string) =>
  Html.component({
    name,
    model: Schema.Null,
    message: UiSchema.TaggedEnum({ PressedClear: {} }),
  }).make({
    init: () => null,
    update: {
      PressedClear: ($) =>
        $.run(HtmlCommand.Focus.make({ ref: Target }).pipe(Command.asNoop)),
    },
    parts: (p) => ({
      target: p.part((b) => b.ref(Target)),
      clear: p.part("button", (b) => b.on("click", { _tag: "PressedClear" })),
    }),
  });
