import { ToggleButtonGroup } from "astryx-effect/ToggleButtonGroup.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const ToggleButtonGroupVerticalMessage = UiSchema.TaggedEnum({
  ToggledPanel: { value: Schema.Array(Schema.String) },
});

export const ToggleButtonGroupVertical = Html.component({
  name: "ToggleButtonGroupVertical",
  model: Schema.Struct({ panel: Schema.Array(Schema.String) }),
  message: ToggleButtonGroupVerticalMessage,
}).make({
  init: () => ({ panel: ["layers"] }),
  update: ($, { value }) => $.evolve({ panel: () => value }),
  view: (h, model) =>
    ToggleButtonGroup(
      h,
      {
        label: "Panel",
        props: { value: model.panel, orientation: "vertical" },
        onEmit: {
          Toggled: ({ value }) =>
            ToggleButtonGroupVerticalMessage.ToggledPanel({ value }),
        },
      },
      [
        { value: "layers", label: "Layers" },
        { value: "assets", label: "Assets" },
        { value: "history", label: "History", disabled: true },
      ],
    ),
});
