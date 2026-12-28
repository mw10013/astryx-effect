import { HStack } from "astryx-effect/HStack.ts";
import { Selector } from "astryx-effect/Selector.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";

const Variant = Schema.Literals(["input", "secondary", "ghost"]);

const PERIODS = ["Today", "Last 7 days", "Last 30 days", "This year"];

const SelectorVariantsMessage = UiSchema.TaggedEnum({
  PickedPeriod: { value: Select.SelectValue },
});

export const SelectorVariants = Html.component({
  name: "SelectorVariants",
  model: Schema.Struct({ period: Select.SelectValue }),
  message: SelectorVariantsMessage,
}).make({
  init: () => ({ period: "Last 7 days" }),
  update: ($, { value }) => $.evolve({ period: () => value }),
  view: (h, model) =>
    HStack(h, { gap: 4, vAlign: "end", wrap: "wrap" }).children(
      Variant.literals.map((variant) =>
        Selector(h, {
          key: variant,
          label: `Period, ${variant}`,
          variant,
          size: "sm",
          startIcon: "calendar",
          props: { items: PERIODS, value: model.period },
          onEmit: {
            Picked: ({ value }) =>
              SelectorVariantsMessage.PickedPeriod({ value }),
          },
        }),
      ),
    ),
});
