import { Icon } from "#astryx-effect/Icon.ts";
import { TopNavItem } from "#astryx-effect/TopNavItem.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  TopNavItem: (h, node, render) => {
    const { icon, ...props } = node.props;
    return TopNavItem(h, {
      ...props,
      icon: icon === undefined ? undefined : Icon(h, { icon, size: "sm" }),
      children:
        node.children.length === 0 ? undefined : node.children.map(render),
    });
  },
};
