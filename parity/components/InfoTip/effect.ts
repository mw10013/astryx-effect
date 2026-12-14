import { InfoTip } from "#astryx-effect/InfoTip.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  InfoTip: (h, node) => InfoTip(h, node.props),
};
