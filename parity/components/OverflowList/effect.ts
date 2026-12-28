import { Badge } from "#astryx-effect/Badge.ts";
import { OverflowList } from "#astryx-effect/OverflowList.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  OverflowList: (h, node, render) =>
    OverflowList(
      h,
      {
        ...node.props,
        overflowRenderer: (hidden) =>
          Badge(h, { label: `+${String(hidden.length)}` }),
      },
      node.children.map((child, index) => ({
        value: String(index),
        content: render(child),
      })),
    ),
};
