import { HStack } from "astryx-effect/HStack.ts";
import { ToggleButton } from "astryx-effect/ToggleButton.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const ToggleButtonStatesMessage = UiSchema.TaggedEnum({
  ToggledSync: { pressed: Schema.Boolean },
  ToggledWhileSaving: {},
});

export const ToggleButtonStates = Html.component({
  name: "ToggleButtonStates",
  model: Schema.Struct({ sync: Schema.Boolean }),
  message: ToggleButtonStatesMessage,
}).make({
  init: () => ({ sync: false }),
  update: {
    ToggledSync: ($, { pressed }) => $.evolve({ sync: () => pressed }),
    ToggledWhileSaving: ($) => $.model,
  },
  view: (h, model) =>
    HStack(h, { gap: 2, wrap: "wrap" }).children(
      ToggleButton(h, {
        label: "Sync",
        props: { pressed: model.sync },
        onToggle: ({ pressed }) =>
          ToggleButtonStatesMessage.ToggledSync({ pressed }),
      }),
      ToggleButton(h, {
        label: "Saving",
        isLoading: true,
        props: { pressed: true },
        onToggle: () => ToggleButtonStatesMessage.ToggledWhileSaving(),
      }),
      ToggleButton(h, {
        label: "Locked on",
        props: { pressed: true, disabled: true },
      }),
      ToggleButton(h, {
        label: "Locked off",
        props: { pressed: false, disabled: true },
      }),
    ),
});
