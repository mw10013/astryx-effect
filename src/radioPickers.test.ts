import { describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlLocator from "effect/ui/html/testing/HtmlLocator";
import * as HtmlScene from "effect/ui/html/testing/HtmlScene";
import * as UiSchema from "effect/ui/UiSchema";

import { makeRadioList } from "./RadioList.ts";
import { makeSegmentedControl } from "./SegmentedControl.ts";

const Plan = Schema.Literals(["standard", "premium"]);
const Interval = Schema.Literals(["month", "year"]);
const PlanList = makeRadioList({ value: Plan });
const IntervalControl = makeSegmentedControl({ value: Interval });

const Choice = Schema.Struct({ plan: Plan, interval: Interval });
const Message = UiSchema.TaggedEnum({ Changed: { choice: Choice } });

/** A plan picker as saas draws one: a period over a list of plans. */
const Picker = Html.component({
  name: "Picker",
  model: Choice,
  message: Message,
}).make({
  init: () => ({ plan: "standard", interval: "month" }) as const,
  update: (_, { choice }) => choice,
  view: (h, choice) =>
    h.div(
      h.output.children(`${choice.plan} per ${choice.interval}`),
      IntervalControl(
        h,
        {
          key: "interval",
          label: "Billing period",
          props: { value: choice.interval },
          onEmit: {
            Picked: ({ value }) =>
              Message.Changed({ choice: { ...choice, interval: value } }),
          },
        },
        [
          { value: "month", label: "Monthly" },
          { value: "year", label: "Annual" },
        ],
      ),
      PlanList(
        h,
        {
          key: "plan",
          label: "Plan",
          props: { value: choice.plan },
          onEmit: {
            Picked: ({ value }) =>
              Message.Changed({ choice: { ...choice, plan: value } }),
          },
        },
        [
          { value: "standard", label: "Standard" },
          { value: "premium", label: "Premium" },
        ],
      ),
    ),
});

const shown = HtmlLocator.role("status");

describe("makeRadioList and makeSegmentedControl", () => {
  it.effect("let a Scene of the caller stand in for their kit group", () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(Picker, {});
      s.childEmit(IntervalControl.RadioGroup, "interval", {
        _tag: "Picked",
        value: "year",
      })
        .expect(shown)
        .toHaveText("standard per year")
        .childEmit(PlanList.RadioGroup, "plan", {
          _tag: "Picked",
          value: "premium",
        })
        .expect(shown)
        .toHaveText("premium per year");
    }),
  );
});
