import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const TextInputStatesMessage = UiSchema.TaggedEnum({
  ChangedCity: { value: Schema.String },
});

export const TextInputStates = Html.component({
  name: "TextInputStates",
  model: Schema.Struct({ city: Schema.String }),
  message: TextInputStatesMessage,
}).make({
  init: () => ({ city: "" }),
  update: ($, { value }) => $.evolve({ city: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: 320 }).children(
      TextInput(h, {
        key: "city",
        labelTooltip: "Your billing address determines your tax rate.",
        label: "City",
        isOptional: true,
        placeholder: "London",
        props: { value: model.city },
        onUpdate: ({ value }) => TextInputStatesMessage.ChangedCity({ value }),
      }),
      TextInput(h, {
        key: "id",
        isLoading: true,
        label: "Account ID",
        isReadOnly: true,
        props: { value: "acct_4821" },
      }),
      TextInput(h, {
        key: "plan",
        disabledMessage: "Only the account owner can change plans.",
        label: "Plan",
        description: "Change it from billing",
        props: { value: "Team", disabled: true },
      }),
    ),
});
