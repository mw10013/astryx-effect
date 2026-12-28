import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "#astryx-effect/Button.ts";
import { TableSelectionToolbar } from "#astryx-effect/TableSelectionToolbar.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

const Message = UiSchema.TaggedEnum({ ClearedSelection: {} });

const HeldToolbar = Html.component({
  name: "HeldTableSelectionToolbar",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({}),
  message: Message,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const { actions, selectionLabel, ...look } = (
      h.props.node as NodeOf<"TableSelectionToolbar">
    ).props;
    return h.div.children(
      TableSelectionToolbar(h, {
        ...look,
        onClearSelection: Message.ClearedSelection(),
        renderSelectionLabel:
          selectionLabel === undefined ? undefined : () => selectionLabel,
        props: { items: actions?.map((value) => ({ value })) ?? [] },
        ...(actions === undefined
          ? {}
          : {
              startContent: (toolbar) =>
                actions.map((value) =>
                  Button(h, {
                    label: value,
                    variant: "ghost",
                    size: look.size ?? "sm",
                    element: toolbar.button({ element: h.button, value }),
                  }),
                ),
            }),
      }),
    );
  },
});

export const renderers: Renderers = {
  TableSelectionToolbar: (h, node) => HeldToolbar(h, { props: { node } }),
};
