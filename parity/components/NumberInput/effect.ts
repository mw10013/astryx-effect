import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { NumberInput } from "#astryx-effect/NumberInput.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  NumberInput: (h, node) => NumberInput(h, node.props),
};

const LiveMessage = UiSchema.TaggedEnum({
  ValueChanged: { value: Schema.NullOr(Schema.Number) },
});

/** The field with its value in its Model, as the gallery draws it. */
const LiveNumberInput = Html.component({
  name: "LiveNumberInput",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({ value: Schema.NullOr(Schema.Number) }),
  message: LiveMessage,
}).make({
  init: ({ props }) => ({
    value: (props.node as NodeOf<"NumberInput">).props.props.value,
  }),
  update: ($, { value }) => $.evolve({ value: () => value }),
  view: (h, model) => {
    const node = h.props.node as NodeOf<"NumberInput">;
    return NumberInput(h, {
      ...node.props,
      props: { ...node.props.props, value: model.value },
      onEmit: {
        Updated: ({ value }) => LiveMessage.ValueChanged({ value }),
        Committed: () => undefined,
      },
    });
  },
});

export const liveRenderers: Renderers = {
  NumberInput: (h, node) => LiveNumberInput(h, { props: { node } }),
};
