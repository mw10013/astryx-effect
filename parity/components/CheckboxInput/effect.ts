import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { CheckboxInput } from "#astryx-effect/CheckboxInput.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  CheckboxInput: (h, node) => CheckboxInput(h, node.props),
};

const LiveMessage = UiSchema.TaggedEnum({
  Toggled: { checked: Schema.Boolean },
});

/** The checkbox with its value in its Model, as the gallery draws it. */
const LiveCheckboxInput = Html.component({
  name: "LiveCheckboxInput",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({
    checked: Schema.Boolean,
    indeterminate: Schema.Boolean,
  }),
  message: LiveMessage,
}).make({
  init: ({ props }) => {
    const { checked, indeterminate } = (props.node as NodeOf<"CheckboxInput">)
      .props.props;
    return { checked: checked === true, indeterminate: indeterminate === true };
  },
  update: ($, { checked }) => $.evolve({ checked, indeterminate: false }),
  view: (h, model) => {
    const node = h.props.node as NodeOf<"CheckboxInput">;
    return CheckboxInput(h, {
      ...node.props,
      props: { ...node.props.props, ...model },
      onEmit: { Toggled: ({ checked }) => LiveMessage.Toggled({ checked }) },
    });
  },
});

export const liveRenderers: Renderers = {
  CheckboxInput: (h, node) => LiveCheckboxInput(h, { props: { node } }),
};
