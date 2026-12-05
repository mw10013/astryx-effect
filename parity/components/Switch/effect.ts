import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Switch } from "#astryx-effect/Switch.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Switch: (h, node) => Switch(h, node.props),
};

const LiveMessage = UiSchema.TaggedEnum({
  Toggled: { checked: Schema.Boolean },
});

/** The switch with its value in its Model, as the gallery draws it. */
const LiveSwitch = Html.component({
  name: "LiveSwitch",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({ checked: Schema.Boolean }),
  message: LiveMessage,
}).make({
  init: ({ props }) => ({
    checked: (props.node as NodeOf<"Switch">).props.props.checked,
  }),
  update: ($, { checked }) => $.evolve({ checked: () => checked }),
  view: (h, model) => {
    const node = h.props.node as NodeOf<"Switch">;
    return Switch(h, {
      ...node.props,
      props: { ...node.props.props, checked: model.checked },
      onToggle: ({ checked }) => LiveMessage.Toggled({ checked }),
    });
  },
});

export const liveRenderers: Renderers = {
  Switch: (h, node) => LiveSwitch(h, { props: { node } }),
};
