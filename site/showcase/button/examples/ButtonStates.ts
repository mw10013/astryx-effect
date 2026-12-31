import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Message = UiSchema.TaggedEnum({ Save: {}, Saved: {} });
const Save = Command.make("ButtonStates.Save", {}, () =>
  Effect.as(Effect.sleep("3 seconds"), Message.Saved()),
);

export const ButtonStates = Html.component({
  name: "ButtonStates",
  model: Schema.Struct({ saving: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ saving: false }),
  update: {
    Save: ($) => $.evolve({ saving: () => true }).run(Save.make()),
    Saved: ($) => $.evolve({ saving: () => false }),
  },
  view: (h, { saving }) =>
    HStack(h, { gap: 2, wrap: "wrap" }).children(
      Button(h, { label: "Disabled", props: { disabled: true } }),
      Button(h, {
        label: "Focusable when disabled",
        props: { disabled: true, focusableWhenDisabled: true },
      }),
      Button(h, {
        label: "Save",
        variant: "primary",
        isLoading: saving,
        onPress: Message.Save(),
      }),
    ),
});
