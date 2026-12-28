import { Switch } from "astryx-effect/Switch.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const SwitchStatesMessage = UiSchema.TaggedEnum({
  ToggledTerms: { checked: Schema.Boolean },
  ToggledWhileSyncing: {},
});

export const SwitchStates = Html.component({
  name: "SwitchStates",
  model: Schema.Struct({ terms: Schema.Boolean }),
  message: SwitchStatesMessage,
}).make({
  init: () => ({ terms: false }),
  update: {
    ToggledTerms: ($, { checked }) => $.evolve({ terms: () => checked }),
    ToggledWhileSyncing: ($) => $.model,
  },
  view: (h, model) =>
    VStack(h, { gap: 4, width: 320 }).children(
      Switch(h, {
        key: "terms",
        labelTooltip: "Confirm you have read the terms.",
        labelIcon: "check",
        label: "Accept the terms",
        isRequired: true,
        props: { checked: model.terms, invalid: !model.terms },
        error: "Accept the terms to continue",
        status: { type: "success", message: "Thanks, you're all set" },
        onToggle: ({ checked }) =>
          SwitchStatesMessage.ToggledTerms({ checked }),
      }),
      Switch(h, {
        key: "sync",
        label: "Syncing",
        isLoading: true,
        props: { checked: true },
        onToggle: () => SwitchStatesMessage.ToggledWhileSyncing(),
      }),
      Switch(h, {
        key: "locked-on",
        disabledMessage: "Ask your administrator to change this setting.",
        label: "Managed by your organization",
        props: { checked: true, disabled: true },
      }),
      Switch(h, {
        key: "locked-off",
        label: "Unavailable on your plan",
        props: { checked: false, disabled: true },
      }),
    ),
});
