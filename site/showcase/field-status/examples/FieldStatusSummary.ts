import { Button } from "astryx-effect/Button.ts";
import { CheckboxInput } from "astryx-effect/CheckboxInput.ts";
import { FieldStatus } from "astryx-effect/FieldStatus.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const FieldStatusSummaryMessage = UiSchema.TaggedEnum({
  ToggledTerms: { checked: Schema.Boolean },
  PressedContinue: {},
});

export const FieldStatusSummary = Html.component({
  name: "FieldStatusSummary",
  model: Schema.Struct({ accepted: Schema.Boolean, blocked: Schema.Boolean }),
  message: FieldStatusSummaryMessage,
}).make({
  init: () => ({ accepted: false, blocked: false }),
  update: {
    ToggledTerms: (_, { checked }) => ({ accepted: checked, blocked: false }),
    PressedContinue: ($) => $.evolve({ blocked: !$.model.accepted }),
  },
  view: (h, model) =>
    VStack(h, { gap: 4 }).children(
      CheckboxInput(h, {
        label: "I accept the terms",
        props: { checked: model.accepted },
        onEmit: {
          Toggled: ({ checked }) =>
            FieldStatusSummaryMessage.ToggledTerms({ checked }),
        },
      }),
      HStack(h, { gap: 3, vAlign: "center" }).children(
        Button(h, {
          label: "Continue",
          variant: "primary",
          onPress: FieldStatusSummaryMessage.PressedContinue(),
        }),
        model.blocked &&
          FieldStatus(h, {
            type: "error",
            variant: "detached",
            message: "Accept the terms first",
          }),
      ),
    ),
});
