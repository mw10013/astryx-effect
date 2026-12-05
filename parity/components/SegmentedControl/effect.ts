import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { SegmentedControl } from "#astryx-effect/SegmentedControl.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  SegmentedControl: (h, node) =>
    SegmentedControl(
      h,
      node.props,
      node.children.map((item) => item.props),
    ),
};

const LiveMessage = UiSchema.TaggedEnum({
  ValueChanged: { value: Schema.String },
});

/** The control with its value in its Model, as the gallery draws it. */
const LiveSegmentedControl = Html.component({
  name: "LiveSegmentedControl",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({ value: Schema.String }),
  message: LiveMessage,
}).make({
  init: ({ props }) => ({
    value: (props.node as NodeOf<"SegmentedControl">).props.props.value ?? "",
  }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) => {
    const node = h.props.node as NodeOf<"SegmentedControl">;
    return SegmentedControl(
      h,
      {
        ...node.props,
        props: { ...node.props.props, value: model.value },
        onEmit: {
          Picked: ({ value }) => LiveMessage.ValueChanged({ value }),
        },
      },
      node.children.map((item) => item.props),
    );
  },
});

export const liveRenderers: Renderers = {
  SegmentedControl: (h, node) => LiveSegmentedControl(h, { props: { node } }),
};
