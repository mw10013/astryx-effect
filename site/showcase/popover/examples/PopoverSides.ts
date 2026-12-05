import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Popover } from "astryx-effect/Popover.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Side = Schema.Literals(["top", "bottom", "left", "right"]);

const PopoverSidesMessage = UiSchema.TaggedEnum({
  RequestedOpen: { side: Side },
  RequestedClose: { side: Side },
});

export const PopoverSides = Html.component({
  name: "PopoverSides",
  model: Schema.Struct({ open: Schema.NullOr(Side) }),
  message: PopoverSidesMessage,
}).make({
  init: () => ({ open: null }),
  update: {
    RequestedOpen: ($, { side }) => $.evolve({ open: side }),
    RequestedClose: ($, { side }) =>
      $.evolve({ open: (open) => (open === side ? null : open) }),
  },
  view: (h, model) =>
    HStack(h, { gap: 2, wrap: "wrap" }).children(
      Side.literals.map((side) =>
        Popover(h, {
          key: side,
          label: `Popover on the ${side}`,
          content: `Placed on the ${side}.`,
          props: { open: model.open === side, side, align: "center" },
          onEmit: {
            RequestedOpen: () => PopoverSidesMessage.RequestedOpen({ side }),
            RequestedClose: () => PopoverSidesMessage.RequestedClose({ side }),
            Settled: () => undefined,
          },
          view: (popover) =>
            Button(h, {
              label: side,
              variant: "secondary",
              element: popover.trigger({ element: h.button }),
            }),
        }),
      ),
    ),
});
