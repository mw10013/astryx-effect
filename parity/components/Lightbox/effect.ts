import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "#astryx-effect/Button.ts";
import { Lightbox } from "#astryx-effect/Lightbox.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

import { BOX_HEIGHT, OPEN_LABEL } from "./cases.ts";

const LiveMessage = UiSchema.TaggedEnum({
  OpenChanged: { isOpen: Schema.Boolean },
  IndexChanged: { index: Schema.Number },
});

/** The button that opens the lightbox, with its open state and index in its Model. */
const LiveLightbox = Html.component({
  name: "LiveLightbox",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({ isOpen: Schema.Boolean, index: Schema.Number }),
  message: LiveMessage,
}).make({
  init: ({ props }) => ({
    isOpen: false,
    index: (props.node as NodeOf<"Lightbox">).props.index ?? 0,
  }),
  update: {
    OpenChanged: ($, { isOpen }) => $.evolve({ isOpen }),
    IndexChanged: ($, { index }) => $.evolve({ index }),
  },
  view: (h, model) => {
    const node = h.props.node as NodeOf<"Lightbox">;
    return h.div.style({ height: `${String(BOX_HEIGHT)}px` }).children(
      Button(h, {
        label: OPEN_LABEL,
        onPress: LiveMessage.OpenChanged({ isOpen: true }),
      }),
      Lightbox(h, {
        media: node.props.media,
        hasZoom: node.props.hasZoom,
        index: model.index,
        onIndexChange: (index) => LiveMessage.IndexChanged({ index }),
        props: { open: model.isOpen },
        onEmit: {
          RequestedOpen: () => undefined,
          RequestedClose: () => LiveMessage.OpenChanged({ isOpen: false }),
          Settled: () => undefined,
        },
      }),
    );
  },
});

export const renderers: Renderers = {
  Lightbox: (h, node) => LiveLightbox(h, { props: { node } }),
};
