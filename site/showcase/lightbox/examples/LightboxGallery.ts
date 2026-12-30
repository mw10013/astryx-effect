import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Lightbox, type LightboxMedia } from "astryx-effect/Lightbox.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { DESERT, DUSK, MEADOW } from "./pictures.ts";

const PHOTOS: readonly LightboxMedia[] = [
  { src: DUSK, alt: "A dark hill at dusk", caption: "Dusk over the ridge" },
  { src: MEADOW, alt: "A green hill" },
  {
    src: DESERT,
    alt: "A red dune",
    caption:
      "The dunes at noon. A thin line of footprints crosses the ridge from the left, then disappears behind the crest. By late afternoon the wind will have covered the tracks and moved the ridge a little farther east.",
  },
];

const LightboxGalleryMessage = UiSchema.TaggedEnum({
  PressedPhoto: { index: Schema.Number },
  ChangedIndex: { index: Schema.Number },
  RequestedClose: {},
});

export const LightboxGallery = Html.component({
  name: "LightboxGallery",
  model: Schema.Struct({ open: Schema.Boolean, index: Schema.Number }),
  message: LightboxGalleryMessage,
}).make({
  init: () => ({ open: false, index: 0 }),
  update: {
    PressedPhoto: ($, { index }) => $.evolve({ open: true, index }),
    ChangedIndex: ($, { index }) => $.evolve({ index }),
    RequestedClose: ($) => $.evolve({ open: false }),
  },
  view: (h, model) =>
    HStack(h, { gap: 2 }).children(
      PHOTOS.map((photo, index) =>
        Button(h, {
          label: photo.alt,
          onPress: LightboxGalleryMessage.PressedPhoto({ index }),
        }),
      ),
      Lightbox(h, {
        media: PHOTOS,
        hasZoom: true,
        index: model.index,
        onIndexChange: (index) =>
          LightboxGalleryMessage.ChangedIndex({ index }),
        props: { open: model.open },
        onEmit: {
          RequestedOpen: () => undefined,
          RequestedClose: () => LightboxGalleryMessage.RequestedClose(),
          Settled: () => undefined,
        },
      }),
    ),
});
