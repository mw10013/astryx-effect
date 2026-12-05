import { Badge } from "#astryx-effect/Badge.ts";
import { Icon } from "#astryx-effect/Icon.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Badge: (h, node) => {
    const { icon, ...props } = node.props;
    return Badge(h, {
      ...props,
      icon: icon === undefined ? undefined : Icon(h, { icon, size: "sm" }),
    });
  },
};
