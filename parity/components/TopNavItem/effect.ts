import { Icon } from "#astryx-effect/Icon.ts";
import { TopNavItem } from "#astryx-effect/TopNavItem.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  TopNavItem: (h, node) => {
    const { icon, ...props } = node.props;
    return TopNavItem(h, {
      ...props,
      icon: icon === undefined ? undefined : Icon(h, { icon, size: "sm" }),
    });
  },
};
