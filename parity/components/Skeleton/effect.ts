import { Skeleton } from "#astryx-effect/Skeleton.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Skeleton: (h, node) => Skeleton(h, node.props),
};
