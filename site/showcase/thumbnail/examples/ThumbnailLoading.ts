import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { Thumbnail } from "astryx-effect/Thumbnail.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { DUSK } from "./pictures.ts";

const captioned = <M>(
  h: Html.H<M>,
  caption: string,
  thumbnail: View.Input<M>,
) =>
  VStack(h, { gap: 2, hAlign: "center" }).children(
    thumbnail,
    Text(h, { type: "supporting", color: "secondary" }).children(caption),
  );

export const ThumbnailLoading = Html.component({
  name: "ThumbnailLoading",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 6, wrap: "wrap", vAlign: "start" }).children(
      captioned(
        h,
        "Processing",
        Thumbnail(h, { label: "scan.png", isLoading: true }),
      ),
      captioned(
        h,
        "Uploading",
        Thumbnail(h, {
          src: DUSK,
          alt: "A dark hill at dusk",
          label: "dusk.png",
          isLoading: true,
        }),
      ),
    ),
});
