import { HStack } from "astryx-effect/HStack.ts";
import { Skeleton } from "astryx-effect/Skeleton.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const SkeletonRadii = Html.component({
  name: "SkeletonRadii",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 4, vAlign: "center" }).children(
      Skeleton(h, { width: 64, height: 64, radius: "none" }),
      Skeleton(h, { width: 64, height: 64, radius: 1 }),
      Skeleton(h, { width: 64, height: 64, radius: 2 }),
      Skeleton(h, { width: 64, height: 64 }),
      Skeleton(h, { width: 64, height: 64, radius: "rounded" }),
    ),
});
