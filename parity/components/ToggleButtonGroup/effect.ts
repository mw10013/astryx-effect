import { ToggleButtonGroup } from "#astryx-effect/ToggleButtonGroup.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ToggleButtonGroup: (h, node) => {
    const { items, ...props } = node.props;
    return ToggleButtonGroup(h, props, items);
  },
};
