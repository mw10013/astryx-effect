import { ToggleButton } from "#astryx-effect/ToggleButton.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ToggleButton: (h, node) => ToggleButton(h, node.props),
};
