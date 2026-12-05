import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

import { PICTURE } from "./picture.ts";

export const AspectRatioEllipse = Html.component({
  name: "AspectRatioEllipse",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 6, vAlign: "center" }).children(
      VStack(h, { width: 120 }).children(
        AspectRatio(
          h,
          { ratio: 1, shape: "ellipse", fit: "cover" },
          h.img.attr("src", PICTURE).attr("alt", "A circle"),
        ),
      ),
      VStack(h, { width: 200 }).children(
        AspectRatio(
          h,
          { ratio: 2, shape: "ellipse", fit: "cover" },
          h.img.attr("src", PICTURE).attr("alt", "An oval"),
        ),
      ),
    ),
});
