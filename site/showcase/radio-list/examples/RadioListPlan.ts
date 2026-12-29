import { RadioList } from "astryx-effect/RadioList.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const RadioListPlanMessage = UiSchema.TaggedEnum({
  PickedPlan: { value: Schema.NullOr(Schema.String) },
});

export const RadioListPlan = Html.component({
  name: "RadioListPlan",
  model: Schema.Struct({ plan: Schema.NullOr(Schema.String) }),
  message: RadioListPlanMessage,
}).make({
  init: () => ({ plan: "team" }),
  update: ($, { value }) => $.evolve({ plan: () => value }),
  view: (h, model) =>
    RadioList(
      h,
      {
        label: "Plan",
        description: "Billed monthly; change it at any time",
        width: 320,
        isClearable: true,
        onClear: RadioListPlanMessage.PickedPlan({ value: null }),
        props: { value: model.plan, name: "plan" },
        onEmit: {
          Picked: ({ value }) => RadioListPlanMessage.PickedPlan({ value }),
        },
      },
      [
        {
          value: "free",
          label: "Free",
          description: "Up to 3 projects",
          endContent: "$0",
        },
        {
          value: "team",
          label: "Team",
          description: "Unlimited projects",
          endContent: "$12",
        },
        {
          value: "enterprise",
          label: "Enterprise",
          description: "Talk to sales",
          endContent: "Custom",
          disabled: true,
        },
      ],
    ),
});
