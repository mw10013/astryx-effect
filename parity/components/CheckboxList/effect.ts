import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { CheckboxList } from "#astryx-effect/CheckboxList.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  CheckboxList: (h, node) =>
    CheckboxList(
      h,
      node.props,
      node.children.map((item) => item.props),
    ),
};

const LiveMessage = UiSchema.TaggedEnum({
  Updated: { value: Schema.Array(Schema.String) },
});

/** The list with its value in its Model, as the gallery draws it. */
const LiveCheckboxList = Html.component({
  name: "LiveCheckboxList",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({ value: Schema.Array(Schema.String) }),
  message: LiveMessage,
}).make({
  init: ({ props }) => ({
    value: (props.node as NodeOf<"CheckboxList">).props.props.value,
  }),
  update: ($, { value }) => $.evolve({ value: () => value }),
  view: (h, model) => {
    const node = h.props.node as NodeOf<"CheckboxList">;
    return CheckboxList(
      h,
      {
        ...node.props,
        props: { ...node.props.props, value: model.value },
        onEmit: { Updated: ({ value }) => LiveMessage.Updated({ value }) },
      },
      node.children.map((item) => item.props),
    );
  },
});

export const liveRenderers: Renderers = {
  CheckboxList: (h, node) => LiveCheckboxList(h, { props: { node } }),
};
