import { Icon } from "#astryx-effect/Icon.ts";
import { NavIcon } from "#astryx-effect/NavIcon.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  NavIcon: (h, node) =>
    NavIcon(h, { icon: Icon(h, { icon: node.props.icon, size: "sm" }) }),
};
