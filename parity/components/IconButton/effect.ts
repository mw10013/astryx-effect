import { IconButton } from "#astryx-effect/IconButton.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  IconButton: (h, node) => IconButton(h, node.props),
};
