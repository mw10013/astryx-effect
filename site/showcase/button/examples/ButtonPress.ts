import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const ButtonPressMessage = UiSchema.TaggedEnum({ Pressed: {} });

export const ButtonPress = Html.component({
  name: "ButtonPress",
  model: Schema.Struct({ presses: Schema.Number }),
  message: ButtonPressMessage,
}).make({
  init: () => ({ presses: 0 }),
  update: ($) => $.evolve({ presses: (presses) => presses + 1 }),
  view: (h, model) =>
    HStack(h, { gap: 3, vAlign: "center" }).children(
      Button(h, {
        label: "Press me",
        variant: "primary",
        onPress: ButtonPressMessage.Pressed(),
      }),
      Text(h, { type: "supporting", hasTabularNumbers: true }).children(
        `Pressed ${String(model.presses)} times`,
      ),
    ),
});
