import { Avatar } from "#astryx-effect/Avatar.ts";
import type { Renderers } from "#parity/effect.ts";

import { STATUS_DOT_STYLE } from "./cases.ts";

export const renderers: Renderers = {
  Avatar: (h, node) => {
    const { hasStatus, src, ...props } = node.props;
    return Avatar(h, {
      ...props,
      props: { src },
      status: hasStatus === true && h.span.style(STATUS_DOT_STYLE),
    });
  },
};
