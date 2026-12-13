import { HStack } from "astryx-effect/HStack.ts";
import { Skeleton } from "astryx-effect/Skeleton.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const SkeletonCard = Html.component({
  name: "SkeletonCard",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 4 })
      .attr("aria-busy", "true")
      .children(
        Skeleton(h, { width: 320, height: 160, index: 0 }),
        HStack(h, { gap: 3, vAlign: "center" }).children(
          Skeleton(h, { width: 40, height: 40, radius: "rounded", index: 1 }),
          VStack(h, { gap: 2 }).children(
            Skeleton(h, { width: 200, height: 16, radius: 1, index: 2 }),
            Skeleton(h, { width: 140, height: 12, radius: 1, index: 3 }),
          ),
        ),
        Skeleton(h, { width: 320, height: 12, radius: 1, index: 4 }),
        Skeleton(h, { width: 280, height: 12, radius: 1, index: 5 }),
      ),
});
