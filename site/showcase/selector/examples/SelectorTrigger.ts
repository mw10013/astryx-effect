import { Button } from "astryx-effect/Button.ts";
import { Selector } from "astryx-effect/Selector.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";

const ORDERS = [
  { value: "newest", label: "Newest" },
  { value: "price", label: "Lowest price" },
  { value: "rating", label: "Best rated" },
];

const SelectorTriggerMessage = UiSchema.TaggedEnum({
  PickedOrder: { value: Select.SelectValue },
});

export const SelectorTrigger = Html.component({
  name: "SelectorTrigger",
  model: Schema.Struct({ order: Select.SelectValue }),
  message: SelectorTriggerMessage,
}).make({
  init: () => ({ order: "newest" }),
  update: ($, { value }) => $.evolve({ order: () => value }),
  view: (h, model) =>
    Selector(h, {
      label: "Sort by",
      props: { items: ORDERS, value: model.order },
      onEmit: {
        Picked: ({ value }) => SelectorTriggerMessage.PickedOrder({ value }),
      },
      renderTrigger: ({ selected, trigger }) =>
        Button(h, {
          label: `Sort: ${selected?.label ?? "none"}`,
          variant: "secondary",
          element: trigger(h.button),
        }),
    }),
});
