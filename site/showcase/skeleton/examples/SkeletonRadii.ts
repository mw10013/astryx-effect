import { HStack } from "astryx-effect/HStack.ts";
import { Skeleton } from "astryx-effect/Skeleton.ts";
import type * as Html from "effect/ui/html/Html";

export const SkeletonRadii = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 4, vAlign: "center" }).children(
    Skeleton(h, { width: 64, height: 64, radius: "none" }),
    Skeleton(h, { width: 64, height: 64, radius: 1 }),
    Skeleton(h, { width: 64, height: 64, radius: 2 }),
    Skeleton(h, { width: 64, height: 64 }),
    Skeleton(h, { width: 64, height: 64, radius: "rounded" }),
  );
