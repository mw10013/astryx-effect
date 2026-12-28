import { Outline } from "#astryx-effect/Outline.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Outline: (h, { props }) => Outline(h, props),
};
