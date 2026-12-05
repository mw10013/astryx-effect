import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { Thumbnail } from "astryx-effect/Thumbnail.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { DESERT, DUSK, MEADOW } from "./pictures.ts";

const FILES = [
  { name: "dusk.png", alt: "A dark hill at dusk", size: "1.2 MB", src: DUSK },
  { name: "meadow.png", alt: "A green hill", size: "860 KB", src: MEADOW },
  { name: "desert.png", alt: "A red dune", size: "2.4 MB", src: DESERT },
];

const ThumbnailAttachmentsMessage = UiSchema.TaggedEnum({
  ToggledPreviews: {},
});

export const ThumbnailAttachments = Html.component({
  name: "ThumbnailAttachments",
  model: Schema.Struct({ showsPreviews: Schema.Boolean }),
  message: ThumbnailAttachmentsMessage,
}).make({
  init: () => ({ showsPreviews: true }),
  update: {
    ToggledPreviews: ($) =>
      $.evolve({ showsPreviews: (showsPreviews) => !showsPreviews }),
  },
  view: (h, model) =>
    VStack(h, { gap: 4 }).children(
      VStack(h, { gap: 3 }).children(
        FILES.map((file) =>
          HStack(h, { gap: 3, vAlign: "center" }).children(
            Thumbnail(h, {
              key: file.name,
              src: model.showsPreviews ? file.src : undefined,
              alt: file.alt,
              label: file.name,
            }),
            VStack(h, { gap: 0.5 }).children(
              Text(h, { weight: "bold" }).children(file.name),
              Text(h, { type: "supporting", color: "secondary" }).children(
                file.size,
              ),
            ),
          ),
        ),
      ),
      HStack(h).children(
        Button(h, {
          label: model.showsPreviews ? "Hide previews" : "Show previews",
          variant: "secondary",
          onPress: ThumbnailAttachmentsMessage.ToggledPreviews(),
        }),
      ),
    ),
});
