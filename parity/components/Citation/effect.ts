import { Citation } from "#astryx-effect/Citation.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Citation: (h, { props }) => Citation(h, props),
};
