import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Thumbnail } from "astryx-effect/Thumbnail.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { DUSK } from "./pictures.ts";

const Message = UiSchema.TaggedEnum({ Toggle: {} });

export const ThumbnailUpload = Html.component({
  name: "ThumbnailUpload",
  model: Schema.Struct({ uploading: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ uploading: false }),
  update: ($) => $.evolve({ uploading: (uploading) => !uploading }),
  view: (h, { uploading }) =>
    HStack(h, { gap: 3, vAlign: "center" }).children(
      Thumbnail(h, {
        src: DUSK,
        alt: "A dark hill at dusk",
        label: "dusk.png",
        isLoading: uploading,
      }),
      Button(h, {
        label: uploading ? "Stop upload" : "Start upload",
        onPress: Message.Toggle(),
      }),
    ),
});
