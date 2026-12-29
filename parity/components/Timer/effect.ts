import { Timer } from "#astryx-effect/Timer.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Timer: (h, node) => Timer(h, { ...node.props, startTime: 4_102_444_800_000 }),
};
