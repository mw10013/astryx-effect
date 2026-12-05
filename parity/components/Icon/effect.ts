import { Icon } from "#astryx-effect/Icon.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Icon: (h, node) => Icon(h, node.props),
};
