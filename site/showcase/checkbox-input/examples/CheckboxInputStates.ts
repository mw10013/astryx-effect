import { CheckboxInput } from "astryx-effect/CheckboxInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const CheckboxInputStatesMessage = UiSchema.TaggedEnum({
  ToggledBackups: { checked: Schema.Boolean },
});

export const CheckboxInputStates = Html.component({
  name: "CheckboxInputStates",
  model: Schema.Struct({ backups: Schema.Boolean }),
  message: CheckboxInputStatesMessage,
}).make({
  init: () => ({ backups: false }),
  update: ($, { checked }) => $.evolve({ backups: () => checked }),
  view: (h, model) =>
    VStack(h, { gap: 3 }).children(
      CheckboxInput(h, {
        key: "backups",
        label: "Nightly backups",
        isOptional: true,
        status: model.backups
          ? { type: "success", message: "Backups run at 2:00" }
          : undefined,
        props: { checked: model.backups, invalid: !model.backups },
        error: "Turn on backups to keep your data",
        onEmit: {
          Toggled: ({ checked }) =>
            CheckboxInputStatesMessage.ToggledBackups({ checked }),
        },
      }),
      CheckboxInput(h, {
        key: "audit",
        isLoading: true,
        label: "Audit log",
        description: "Always on for this plan",
        props: { checked: true, readOnly: true },
      }),
      CheckboxInput(h, {
        key: "sso",
        label: "Single sign-on",
        disabledMessage: "Available on the Enterprise plan",
        props: { checked: false, disabled: true },
      }),
    ),
});
