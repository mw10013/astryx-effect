import { describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlLocator from "effect/ui/html/testing/HtmlLocator";
import * as HtmlScene from "effect/ui/html/testing/HtmlScene";
import * as UiSchema from "effect/ui/UiSchema";

import { ChoicePress, HoldChoice } from "./choiceTouch.ts";
import { showHint } from "./keyboardHint.ts";
import { makeRadioList } from "./RadioList.ts";
import { makeSegmentedControl } from "./SegmentedControl.ts";

const PlanList = makeRadioList({
  value: Schema.Literals(["standard", "premium"]),
});
const IntervalControl = makeSegmentedControl({
  value: Schema.Literals(["month", "year"]),
});

const Message = UiSchema.TaggedEnum({ Picked: { value: Schema.String } });
const onEmit = {
  Picked: ({ value }: { readonly value: string }) => Message.Picked({ value }),
};

const Picker = Html.component({
  name: "Picker",
  model: Schema.Struct({ value: Schema.String }),
  message: Message,
}).make({
  init: () => ({ value: "none" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, { value }) =>
    h.div(
      h.output.children(value),
      IntervalControl(
        h,
        {
          key: "interval",
          label: "Billing period",
          props: { value: "month" },
          onEmit,
        },
        [{ value: "year", label: "Annual" }],
      ),
      PlanList(
        h,
        { key: "plan", label: "Plan", props: { value: "standard" }, onEmit },
        [{ value: "premium", label: "Premium" }],
      ),
    ),
});

const shown = HtmlLocator.role("status");

describe("makeRadioList and makeSegmentedControl", () => {
  it.effect("let a Scene of the caller stand in for their kit group", () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(Picker, {});
      s.expectMount(showHint())
        .expectMount(HoldChoice())
        .expectMount(ChoicePress())
        .childEmit(IntervalControl.RadioGroup, "interval", {
          _tag: "Picked",
          value: "year",
        })
        .expect(shown)
        .toHaveText("year")
        .childEmit(PlanList.RadioGroup, "plan", {
          _tag: "Picked",
          value: "premium",
        })
        .expect(shown)
        .toHaveText("premium");
    }),
  );
});
