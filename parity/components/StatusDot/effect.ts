import { Icon } from "#astryx-effect/Icon.ts";
import { StatusDot } from "#astryx-effect/StatusDot.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  StatusDot: (h, node) => {
    const { icon, ...props } = node.props;
    return StatusDot(h, {
      ...props,
      icon: icon === undefined ? undefined : Icon(h, { icon, size: "xsm" }),
    });
  },
};
