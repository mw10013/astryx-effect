import { HoverCard } from "astryx-effect/HoverCard.ts";
import { HStack } from "astryx-effect/HStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Side = Schema.Literals(["top", "bottom", "inline-start", "inline-end"]);
type Side = typeof Side.Type;

const SIDES: readonly Side[] = ["top", "bottom", "inline-start", "inline-end"];

const HoverCardSidesMessage = UiSchema.TaggedEnum({
  RequestedOpen: { side: Side },
  RequestedClose: { side: Side },
});

export const HoverCardSides = Html.component({
  name: "HoverCardSides",
  model: Schema.Struct({ open: Schema.NullOr(Side) }),
  message: HoverCardSidesMessage,
}).make({
  init: () => ({ open: null }),
  update: {
    RequestedOpen: ($, { side }) => $.evolve({ open: side }),
    RequestedClose: ($, { side }) =>
      $.evolve({ open: (open) => (open === side ? null : open) }),
  },
  view: (h, model) =>
    HStack(h, { gap: 6, wrap: "wrap", vAlign: "center" }).children(
      ...SIDES.map((side) =>
        HoverCard(h, {
          key: side,
          content: `Shown on the ${side} side.`,
          props: { open: model.open === side, side },
          onEmit: {
            RequestedOpen: () => HoverCardSidesMessage.RequestedOpen({ side }),
            RequestedClose: () =>
              HoverCardSidesMessage.RequestedClose({ side }),
            Settled: () => undefined,
          },
          view: (hoverCard) =>
            hoverCard.trigger().attr("href", `#${side}`).children(side),
        }),
      ),
    ),
});
