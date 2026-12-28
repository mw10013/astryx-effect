import { CheckboxList } from "astryx-effect/CheckboxList.ts";
import { HStack } from "astryx-effect/HStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const CheckboxListStatesMessage = UiSchema.TaggedEnum({
  UpdatedDays: { value: Schema.Array(Schema.String) },
});

const DAYS = [
  { value: "mon", label: "Monday" },
  { value: "wed", label: "Wednesday" },
  { value: "fri", isLoading: true, label: "Friday" },
];

export const CheckboxListStates = Html.component({
  name: "CheckboxListStates",
  model: Schema.Struct({ days: Schema.Array(Schema.String) }),
  message: CheckboxListStatesMessage,
}).make({
  init: () => ({ days: [] }),
  update: ($, { value }) => $.evolve({ days: () => value }),
  view: (h, model) =>
    HStack(h, { gap: 6, vAlign: "start", wrap: "wrap" }).children(
      CheckboxList(
        h,
        {
          key: "days",
          label: "Delivery days",
          isRequired: true,
          density: "compact",
          width: 220,
          props: { value: model.days, invalid: model.days.length === 0 },
          error: "Pick at least one day",
          onEmit: {
            Updated: ({ value }) =>
              CheckboxListStatesMessage.UpdatedDays({ value }),
          },
        },
        DAYS,
      ),
      CheckboxList(
        h,
        {
          key: "locked",
          label: "Billing days",
          density: "compact",
          disabledMessage: "Set by your billing plan",
          width: 220,
          props: { value: ["mon"], disabled: true },
        },
        DAYS,
      ),
    ),
});
