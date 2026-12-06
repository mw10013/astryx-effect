import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { HoverCard } from "#astryx-effect/HoverCard.ts";
import type { Renderers } from "#parity/effect.ts";

import type { HoverCardProps } from "./cases.ts";

const HoverCardCaseMessage = UiSchema.TaggedEnum({
  OpenChanged: { open: Schema.Boolean },
});

/** Holds the card's `open`, which Astryx's uncontrolled hover card keeps. */
const HoverCardCase = Html.component({
  name: "HoverCardCase",
  props: Schema.Struct({ hoverCard: Schema.Unknown }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: HoverCardCaseMessage,
}).make({
  init: () => ({ open: false }),
  update: ($, { open }) => $.evolve({ open }),
  view: (h, model) => {
    const { trigger, content, side, align, hasHoverIndication, triggerWidth } =
      h.props.hoverCard as HoverCardProps;
    return HoverCard(h, {
      content,
      hasHoverIndication,
      props: {
        open: model.open,
        ...(side !== undefined && { side }),
        ...(align !== undefined && { align }),
      },
      onEmit: {
        RequestedOpen: () => HoverCardCaseMessage.OpenChanged({ open: true }),
        RequestedClose: () => HoverCardCaseMessage.OpenChanged({ open: false }),
        Settled: () => undefined,
      },
      view: (hoverCard) =>
        hoverCard
          .trigger(
            triggerWidth === undefined
              ? {}
              : {
                  element: h.a.style({
                    display: "inline-block",
                    width: `${String(triggerWidth)}px`,
                  }),
                },
          )
          .attr("href", "#")
          .children(trigger),
    });
  },
});

export const renderers: Renderers = {
  HoverCard: (h, node) =>
    HoverCardCase(h, { props: { hoverCard: node.props } }),
};
