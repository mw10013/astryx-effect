import { Button } from "astryx-effect/Button.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const orders = [
  { value: "name", label: "Name" },
  { value: "date", label: "Date modified" },
  { value: "size", label: "Size" },
];

const DropdownMenuRadioMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  PickedOrder: { value: Schema.String },
});

export const DropdownMenuRadio = Html.component({
  name: "DropdownMenuRadio",
  model: Schema.Struct({ open: Schema.Boolean, order: Schema.String }),
  message: DropdownMenuRadioMessage,
}).make({
  init: () => ({ open: false, order: "name" }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
    PickedOrder: ($, { value }) => $.evolve({ order: value }),
  },
  view: (h, model) =>
    DropdownMenu(h, {
      menuWidth: 200,
      props: {
        open: model.open,
        items: orders.map((order) => ({
          ...order,
          checked: order.value === model.order,
        })),
      },
      onEmit: {
        RequestedOpen: () => DropdownMenuRadioMessage.RequestedOpen(),
        RequestedClose: () => DropdownMenuRadioMessage.RequestedClose(),
        Picked: ({ value }) => DropdownMenuRadioMessage.PickedOrder({ value }),
        Highlighted: () => undefined,
        RequestedQuery: () => undefined,
        Settled: () => undefined,
      },
      items: [
        {
          type: "radio-group",
          label: "Sort by",
          items: orders.map(({ value }) => ({ value })),
        },
      ],
      renderTrigger: ({ trigger }) =>
        Button(h, {
          label: `Sort by ${orders.find(({ value }) => value === model.order)?.label ?? model.order}`,
          variant: "secondary",
          element: trigger({ element: h.button }),
        }),
    }),
});
