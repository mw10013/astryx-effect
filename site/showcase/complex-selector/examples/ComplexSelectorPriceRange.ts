import { Button } from "astryx-effect/Button.ts";
import { ComplexSelector } from "astryx-effect/ComplexSelector.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Slider } from "astryx-effect/Slider.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Range = Schema.Struct({ low: Schema.Number, high: Schema.Number });
type Range = typeof Range.Type;

const FULL: Range = { low: 0, high: 1000 };

const ComplexSelectorPriceRangeMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  MovedDraft: { draft: Range },
  PressedApply: {},
  PressedClear: {},
});

const money = (value: number) => `$${String(value)}`;

const priceLabel = ({ low, high }: Range) =>
  low === FULL.low
    ? `Under ${money(high)}`
    : high === FULL.high
      ? `Over ${money(low)}`
      : `${money(low)} – ${money(high)}`;

export const ComplexSelectorPriceRange = Html.component({
  name: "ComplexSelectorPriceRange",
  model: Schema.Struct({
    open: Schema.Boolean,
    applied: Schema.NullOr(Range),
    draft: Range,
  }),
  message: ComplexSelectorPriceRangeMessage,
}).make({
  init: () => ({ open: false, applied: null, draft: FULL }),
  update: {
    RequestedOpen: ($) =>
      $.evolve({ open: true, draft: () => $.model.applied ?? FULL }),
    RequestedClose: ($) => $.evolve({ open: false }),
    MovedDraft: ($, { draft }) => $.evolve({ draft: () => draft }),
    PressedApply: ($) => {
      const { draft } = $.model;
      const isFull = draft.low === FULL.low && draft.high === FULL.high;
      return $.evolve({ open: false, applied: () => (isFull ? null : draft) });
    },
    PressedClear: ($) => $.evolve({ open: false, applied: () => null }),
  },
  view: (h, model) =>
    ComplexSelector(h, {
      label: "Price",
      placeholder: "Any price",
      triggerLabel:
        model.applied === null ? undefined : priceLabel(model.applied),
      width: 240,
      props: { open: model.open },
      onEmit: {
        RequestedOpen: () => ComplexSelectorPriceRangeMessage.RequestedOpen(),
        RequestedClose: () => ComplexSelectorPriceRangeMessage.RequestedClose(),
        Settled: () => undefined,
      },
      content: VStack(h, { gap: 4, width: 256 }).children(
        Text(h, { type: "large", hasTabularNumbers: true }).children(
          `${money(model.draft.low)} – ${money(model.draft.high)}`,
        ),
        VStack(h, { gap: 1 }).children(
          Slider(h, {
            label: "Price range",
            isLabelHidden: true,
            valueDisplay: "none",
            formatValue: money,
            width: "100%",
            props: {
              value: [model.draft.low, model.draft.high],
              min: FULL.low,
              max: FULL.high,
              step: 50,
              minStepsBetweenValues: 1,
            },
            onEmit: {
              Moved: ({ value }) =>
                typeof value === "number"
                  ? undefined
                  : ComplexSelectorPriceRangeMessage.MovedDraft({
                      draft: {
                        low: value[0] ?? FULL.low,
                        high: value[1] ?? FULL.high,
                      },
                    }),
              Committed: () => undefined,
            },
          }),
          HStack(h, { hAlign: "between" }).children(
            Text(h, { type: "supporting" }).children(money(FULL.low)),
            Text(h, { type: "supporting" }).children(money(FULL.high)),
          ),
        ),
        Divider(h),
        HStack(h, { gap: 2, hAlign: "between" }).children(
          Button(h, {
            label: "Clear",
            variant: "ghost",
            size: "sm",
            props: { disabled: model.applied === null },
            onPress: ComplexSelectorPriceRangeMessage.PressedClear(),
          }),
          Button(h, {
            label: "Apply",
            variant: "primary",
            size: "sm",
            onPress: ComplexSelectorPriceRangeMessage.PressedApply(),
          }),
        ),
      ),
    }),
});
