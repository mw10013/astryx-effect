import { TopNavMenu } from "#astryx-effect/TopNavMenu.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  TopNavMenu: (h, node) => TopNavMenu(h, node.props),
};
