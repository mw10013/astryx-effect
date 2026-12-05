import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { ProgressBar } from "astryx-effect/ProgressBar.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const ProgressBarIndeterminateMessage = UiSchema.TaggedEnum({
  Toggled: {},
});

export const ProgressBarIndeterminate = Html.component({
  name: "ProgressBarIndeterminate",
  model: Schema.Struct({ isDone: Schema.Boolean }),
  message: ProgressBarIndeterminateMessage,
}).make({
  init: () => ({ isDone: false }),
  update: ($) => $.evolve({ isDone: (isDone) => !isDone }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: "100%", maxWidth: 360 }).children(
      ProgressBar(h, {
        label: model.isDone ? "Index built" : "Building the index",
        hasValueLabel: true,
        props: { value: model.isDone ? 100 : null },
      }),
      HStack(h, { hAlign: "end" }).children(
        Button(h, {
          label: model.isDone ? "Rebuild" : "Finish",
          size: "sm",
          onPress: ProgressBarIndeterminateMessage.Toggled(),
        }),
      ),
    ),
});
