import { Button } from "astryx-effect/Button.ts";
import { ComplexSelector } from "astryx-effect/ComplexSelector.ts";
import { HStack } from "astryx-effect/HStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const RATINGS = [1, 2, 3, 4, 5];

const ComplexSelectorTriggerMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  PickedRating: { rating: Schema.Number },
});

export const ComplexSelectorTrigger = Html.component({
  name: "ComplexSelectorTrigger",
  model: Schema.Struct({ open: Schema.Boolean, rating: Schema.Number }),
  message: ComplexSelectorTriggerMessage,
}).make({
  init: () => ({ open: false, rating: 4 }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
    PickedRating: ($, { rating }) =>
      $.evolve({ open: false, rating: () => rating }),
  },
  view: (h, model) =>
    ComplexSelector(h, {
      label: "Rating",
      props: { open: model.open },
      onEmit: {
        RequestedOpen: () => ComplexSelectorTriggerMessage.RequestedOpen(),
        RequestedClose: () => ComplexSelectorTriggerMessage.RequestedClose(),
        Settled: () => undefined,
      },
      renderTrigger: (popover) =>
        Button(h, {
          label: `Rating: ${String(model.rating)}`,
          variant: "secondary",
          element: popover.trigger({ element: h.button }),
        }),
      content: HStack(h, { gap: 1 }).children(
        RATINGS.map((rating) =>
          Button(h, {
            label: String(rating),
            size: "sm",
            variant: rating === model.rating ? "primary" : "ghost",
            onPress: ComplexSelectorTriggerMessage.PickedRating({ rating }),
          }),
        ),
      ),
    }),
});
