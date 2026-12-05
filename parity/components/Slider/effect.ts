import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Slider, type SliderValue } from "#astryx-effect/Slider.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Slider: (h, node) => Slider(h, node.props),
};

const Value = Schema.Union([
  Schema.Number,
  Schema.Tuple([Schema.Number, Schema.Number]),
]);

const LiveMessage = UiSchema.TaggedEnum({
  MovedSlider: { value: Value },
});

/** The slider with its value in its Model, as the gallery draws it. */
const LiveSlider = Html.component({
  name: "LiveSlider",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({ value: Value }),
  message: LiveMessage,
}).make({
  init: ({ props }) => ({
    value: (props.node as NodeOf<"Slider">).props.props.value,
  }),
  update: ($, { value }) => $.evolve({ value: () => value }),
  view: (h, model) => {
    const node = h.props.node as NodeOf<"Slider">;
    return Slider(h, {
      ...node.props,
      props: { ...node.props.props, value: model.value },
      onEmit: {
        Moved: ({ value }) =>
          LiveMessage.MovedSlider({ value: value as SliderValue }),
        Committed: () => undefined,
      },
    });
  },
});

export const liveRenderers: Renderers = {
  Slider: (h, node) => LiveSlider(h, { props: { node } }),
};
