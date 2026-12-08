import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "#astryx-effect/Button.ts";
import { Popover } from "#astryx-effect/Popover.ts";
import type { Renderers } from "#parity/effect.ts";

import type { PopoverProps } from "./cases.ts";

/** Astryx's `placement`, as the kit's logical `side`. */
const SIDES = {
  above: "top",
  below: "bottom",
  start: "inline-start",
  end: "inline-end",
} as const;

const PopoverCaseMessage = UiSchema.TaggedEnum({
  OpenChanged: { open: Schema.Boolean },
});

/** Holds the popover's `open`, which Astryx's uncontrolled popover keeps. */
const PopoverCase = Html.component({
  name: "PopoverCase",
  props: Schema.Struct({ popover: Schema.Unknown, content: Schema.Unknown }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: PopoverCaseMessage,
}).make({
  init: () => ({ open: false }),
  update: ($, { open }) => $.evolve({ open }),
  view: (h, model) => {
    const { button, placement, alignment, isModal, ...look } = h.props
      .popover as PopoverProps;
    return Popover(h, {
      ...look,
      // The content, drawn by the case on its own page; a node that sends no
      // message.
      content: h.props.content as string,
      props: {
        open: model.open,
        ...(placement !== undefined && { side: SIDES[placement] }),
        ...(alignment !== undefined && { align: alignment }),
        ...(isModal !== undefined && { modal: isModal }),
      },
      onEmit: {
        RequestedOpen: () => PopoverCaseMessage.OpenChanged({ open: true }),
        RequestedClose: () => PopoverCaseMessage.OpenChanged({ open: false }),
        Settled: () => undefined,
      },
      view: (popover) =>
        Button(h, {
          label: button.label,
          variant: button.variant,
          element: popover.trigger({ element: h.button }),
        }),
    });
  },
});

export const renderers: Renderers = {
  Popover: (h, node, render) =>
    PopoverCase(h, {
      props: { popover: node.props, content: render(node.props.content) },
    }),
};
