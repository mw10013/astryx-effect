import { Button } from "astryx-effect/Button.ts";
import { withEntryAnimation } from "astryx-effect/entryAnimation.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const EntryMessage = UiSchema.TaggedEnum({ Toggled: {} });

export const GesturesEntry = Html.component({
  name: "GesturesEntry",
  model: Schema.Struct({ shown: Schema.Boolean }),
  message: EntryMessage,
}).make({
  init: () => ({ shown: false }),
  update: ($) => $.evolve({ shown: !$.model.shown }),
  view: (h, { shown }) =>
    VStack(h, { gap: 3, hAlign: "start" }).children(
      Button(h, {
        label: shown ? "Hide examples" : "Show examples",
        onPress: EntryMessage.Toggled(),
      }),
      shown &&
        HStack(h, { gap: 4, wrap: "wrap" }).children(
          (["slideDown", "slideUp", "fadeIn", "scaleIn"] as const).map(
            (preset) =>
              withEntryAnimation(h.div, preset).children(
                Text(h, {}).children(preset),
              ),
          ),
        ),
    ),
});
