import { Field } from "astryx-effect/Field.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Cadence = Schema.Literals(["daily", "weekly", "monthly"]);
const CadenceControl = makeSegmentedControl({ value: Cadence });

const SENT = {
  daily: "Sent every weekday at 9 AM.",
  weekly: "Sent on Mondays at 9 AM.",
  monthly: "Sent on the first of the month at 9 AM.",
};

const FieldScheduleMessage = UiSchema.TaggedEnum({
  PickedCadence: { value: Cadence },
});

export const FieldSchedule = Html.component({
  name: "FieldSchedule",
  model: Schema.Struct({ cadence: Cadence }),
  message: FieldScheduleMessage,
}).make({
  init: () => ({ cadence: "weekly" as const }),
  update: ($, { value }) => $.evolve({ cadence: () => value }),
  view: (h, model) =>
    Field(
      h,
      {
        labelIcon: "info",
        labelTooltip: "Choose how frequently you want an update.",
        label: "How often",
        description: SENT[model.cadence],
        width: 320,
      },
      CadenceControl(
        h,
        {
          label: "How often",
          layout: "fill",
          props: { value: model.cadence },
          onEmit: {
            Picked: ({ value }) =>
              FieldScheduleMessage.PickedCadence({ value }),
          },
        },
        [
          { value: "daily", label: "Weekdays" },
          { value: "weekly", label: "Weekly" },
          { value: "monthly", label: "Monthly" },
        ],
      ),
    ),
});
