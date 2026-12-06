import { Button } from "astryx-effect/Button.ts";
import { Lightbox } from "astryx-effect/Lightbox.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { DUSK } from "./pictures.ts";

const LightboxSingleMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
});

export const LightboxSingle = Html.component({
  name: "LightboxSingle",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: LightboxSingleMessage,
}).make({
  init: () => ({ open: false }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
  },
  view: (h, model) =>
    h.div.children(
      Button(h, {
        label: "View photo",
        onPress: LightboxSingleMessage.RequestedOpen(),
      }),
      Lightbox(h, {
        media: {
          src: DUSK,
          alt: "A dark hill at dusk",
          caption: "The ridge above the valley, just after sunset",
        },
        props: { open: model.open },
        onEmit: {
          RequestedOpen: () => LightboxSingleMessage.RequestedOpen(),
          RequestedClose: () => LightboxSingleMessage.RequestedClose(),
          Settled: () => undefined,
        },
      }),
    ),
});
