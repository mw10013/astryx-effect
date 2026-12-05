import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { TextInput } from "#astryx-effect/TextInput.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  TextInput: (h, node) => TextInput(h, node.props),
};

const LiveMessage = UiSchema.TaggedEnum({
  ValueChanged: { value: Schema.String },
});

/** The field with its value in its Model, as the gallery draws it. */
const LiveTextInput = Html.component({
  name: "LiveTextInput",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({ value: Schema.String }),
  message: LiveMessage,
}).make({
  init: ({ props }) => ({
    value: (props.node as NodeOf<"TextInput">).props.props.value ?? "",
  }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) => {
    const node = h.props.node as NodeOf<"TextInput">;
    return TextInput(h, {
      ...node.props,
      props: { ...node.props.props, value: model.value },
      onUpdate: ({ value }) => LiveMessage.ValueChanged({ value }),
    });
  },
});

export const liveRenderers: Renderers = {
  TextInput: (h, node) => LiveTextInput(h, { props: { node } }),
};
