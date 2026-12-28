import { NumberInput } from "astryx-effect/NumberInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const NumberInputStatesMessage = UiSchema.TaggedEnum({
  UpdatedAge: { value: Schema.NullOr(Schema.Number) },
});

export const NumberInputStates = Html.component({
  name: "NumberInputStates",
  model: Schema.Struct({ age: Schema.NullOr(Schema.Number) }),
  message: NumberInputStatesMessage,
}).make({
  init: () => ({ age: null }),
  update: ($, { value }) => $.evolve({ age: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: 240 }).children(
      NumberInput(h, {
        key: "age",
        label: "Age",
        isOptional: true,
        placeholder: "In years",
        props: {
          value: model.age,
          min: 0,
          format: { maximumFractionDigits: 0 },
        },
        status:
          model.age !== null && model.age < 18
            ? { type: "warning", message: "Some features need you to be 18" }
            : undefined,
        onEmit: {
          Updated: ({ value }) =>
            NumberInputStatesMessage.UpdatedAge({ value }),
          Committed: () => undefined,
        },
      }),
      NumberInput(h, {
        key: "limit",
        label: "Rate limit",
        units: "req/s",
        hasNumberSteppers: true,
        props: { value: 100, readOnly: true },
      }),
      NumberInput(h, {
        key: "quota",
        labelIcon: "info",
        disabledMessage: "Upgrade your plan for more requests.",
        label: "Quota",
        description: "Set by your plan",
        hasNumberSteppers: true,
        props: { value: 20, disabled: true },
      }),
    ),
});
