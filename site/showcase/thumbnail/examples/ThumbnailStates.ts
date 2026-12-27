import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { Thumbnail } from "astryx-effect/Thumbnail.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { DUSK, MEADOW } from "./pictures.ts";

const captioned = <M>(
  h: Html.H<M>,
  caption: string,
  thumbnail: View.Input<M>,
) =>
  VStack(h, { gap: 2, hAlign: "center" }).children(
    thumbnail,
    Text(h, { type: "supporting", color: "secondary" }).children(caption),
  );

export const ThumbnailStates = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 6, wrap: "wrap", vAlign: "start" }).children(
    captioned(
      h,
      "Picture",
      Thumbnail(h, {
        key: "picture",
        src: MEADOW,
        alt: "A green hill",
        label: "meadow.png",
      }),
    ),
    captioned(
      h,
      "Decorative",
      Thumbnail(h, { key: "decorative", src: MEADOW }),
    ),
    captioned(h, "No picture", Thumbnail(h, { label: "untitled.png" })),
    captioned(
      h,
      "Failed to load",
      Thumbnail(h, {
        key: "failed",
        src: "/missing.png",
        alt: "A missing picture",
        label: "missing.png",
      }),
    ),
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
  );
