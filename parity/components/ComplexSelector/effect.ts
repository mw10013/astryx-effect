import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "#astryx-effect/Button.ts";
import { ComplexSelector } from "#astryx-effect/ComplexSelector.ts";
import type { Renderers } from "#parity/effect.ts";

import type { ComplexSelectorProps } from "./cases.ts";

const SIDES = { above: "top", below: "bottom" } as const;

const ComplexSelectorCaseMessage = UiSchema.TaggedEnum({
  OpenChanged: { open: Schema.Boolean },
});

/** Holds the selector's `open`, which Astryx's keeps. */
const ComplexSelectorCase = Html.component({
  name: "ComplexSelectorCase",
  props: Schema.Struct({ selector: Schema.Unknown, content: Schema.Unknown }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: ComplexSelectorCaseMessage,
}).make({
  init: () => ({ open: false }),
  update: ($, { open }) => $.evolve({ open }),
  view: (h, model) => {
    const { button, placement, alignment, props, ...look } = h.props
      .selector as ComplexSelectorProps;
    return ComplexSelector(h, {
      ...look,
      // Drawn by the case on its own page; a node that sends no message.
      content: h.props.content as string,
      props: {
        ...props,
        open: model.open,
        ...(placement !== undefined && { side: SIDES[placement] }),
        ...(alignment !== undefined && { align: alignment }),
      },
      onEmit: {
        RequestedOpen: () =>
          ComplexSelectorCaseMessage.OpenChanged({ open: true }),
        RequestedClose: () =>
          ComplexSelectorCaseMessage.OpenChanged({ open: false }),
        Settled: () => undefined,
      },
      renderTrigger:
        button === undefined
          ? undefined
          : (popover) =>
              Button(h, {
                label: button,
                element: popover.trigger({ element: h.button }),
              }),
    });
  },
});

export const renderers: Renderers = {
  ComplexSelector: (h, node, render) =>
    ComplexSelectorCase(h, {
      props: { selector: node.props, content: render(node.props.content) },
    }),
};
