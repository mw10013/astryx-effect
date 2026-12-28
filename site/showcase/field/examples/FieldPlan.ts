import { Button } from "astryx-effect/Button.ts";
import { Field } from "astryx-effect/Field.ts";
import { FormLayout } from "astryx-effect/FormLayout.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { SelectableCard } from "astryx-effect/SelectableCard.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PLANS = [
  { id: "starter", name: "Starter", detail: "Three seats, one project." },
  { id: "growth", name: "Growth", detail: "Ten seats, every project." },
] as const;

const FieldPlanMessage = UiSchema.TaggedEnum({
  PickedPlan: { id: Schema.String },
  PressedContinue: {},
});

export const FieldPlan = Html.component({
  name: "FieldPlan",
  model: Schema.Struct({
    plan: Schema.NullOr(Schema.String),
    pressed: Schema.Boolean,
  }),
  message: FieldPlanMessage,
}).make({
  init: () => ({ plan: null, pressed: false }),
  update: {
    PickedPlan: ($, { id }) => $.evolve({ plan: id }),
    PressedContinue: ($) => $.evolve({ pressed: true }),
  },
  view: (h, model) =>
    VStack(h, { gap: 4, width: 440, maxWidth: "100%" }).children(
      FormLayout(h, {}, (layout) => [
        Field(
          h,
          {
            label: "Plan",
            description: "You can change it later.",
            isRequired: true,
            statusVariant: "detached",
            formLayout: layout,
            props: { invalid: model.pressed && model.plan === null },
            error: "Pick a plan",
          },
          Grid(h, { columns: { minWidth: 160 }, gap: 3 }).children(
            ...PLANS.map(({ id, name, detail }) =>
              SelectableCard(
                h,
                {
                  key: id,
                  label: `${name} plan`,
                  props: { checked: model.plan === id },
                  onEmit: {
                    Toggled: () => FieldPlanMessage.PickedPlan({ id }),
                  },
                },
                VStack(h, { gap: 1 }).children(
                  Text(h, { type: "label" }).children(name),
                  Text(h, { type: "supporting" }).children(detail),
                ),
              ),
            ),
          ),
        ),
      ]),
      HStack(h).children(
        Button(h, {
          label: "Continue",
          variant: "primary",
          onPress: FieldPlanMessage.PressedContinue(),
        }),
      ),
    ),
});
