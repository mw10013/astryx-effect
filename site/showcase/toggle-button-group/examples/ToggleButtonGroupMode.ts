import { Text } from "astryx-effect/Text.ts";
import { ToggleButtonGroup } from "astryx-effect/ToggleButtonGroup.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const ToggleButtonGroupModeMessage = UiSchema.TaggedEnum({
  ToggledMode: { value: Schema.Array(Schema.String) },
});

export const ToggleButtonGroupMode = Html.component({
  name: "ToggleButtonGroupMode",
  model: Schema.Struct({ mode: Schema.Array(Schema.String) }),
  message: ToggleButtonGroupModeMessage,
}).make({
  init: () => ({ mode: ["move"] }),
  update: ($, { value }) => $.evolve({ mode: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 3, hAlign: "center" }).children(
      ToggleButtonGroup(
        h,
        {
          label: "Transfer mode",
          props: { value: model.mode },
          onEmit: {
            Toggled: ({ value }) =>
              ToggleButtonGroupModeMessage.ToggledMode({ value }),
          },
        },
        [
          { value: "move", label: "Move" },
          { value: "copy", label: "Copy" },
          { value: "link", label: "Link" },
        ],
      ),
      Text(h, { type: "supporting" }).children(
        model.mode.length === 0 ? "No mode" : `Mode: ${model.mode.join(", ")}`,
      ),
    ),
});
