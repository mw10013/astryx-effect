import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { RadioList } from "#astryx-effect/RadioList.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  RadioList: (h, node) =>
    RadioList(
      h,
      node.props,
      node.children.map((item) => item.props),
    ),
};

const LiveMessage = UiSchema.TaggedEnum({
  Picked: { value: Schema.String },
});

/** The list with its value in its Model, as the gallery draws it. */
const LiveRadioList = Html.component({
  name: "LiveRadioList",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: LiveMessage,
}).make({
  init: ({ props }) => ({
    value: (props.node as NodeOf<"RadioList">).props.props.value,
  }),
  update: ($, { value }) => $.evolve({ value: () => value }),
  view: (h, model) => {
    const node = h.props.node as NodeOf<"RadioList">;
    return RadioList(
      h,
      {
        ...node.props,
        props: { ...node.props.props, value: model.value },
        onEmit: { Picked: ({ value }) => LiveMessage.Picked({ value }) },
      },
      node.children.map((item) => item.props),
    );
  },
});

export const liveRenderers: Renderers = {
  RadioList: (h, node) => LiveRadioList(h, { props: { node } }),
};
