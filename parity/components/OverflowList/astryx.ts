import { Badge } from "@astryxdesign/core/Badge";
import { OverflowList } from "@astryxdesign/core/OverflowList";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  OverflowList: (node, render) =>
    createElement(
      loose(OverflowList),
      {
        ...node.props,
        overflowRenderer: (hidden: readonly unknown[]) =>
          createElement(Badge, { label: `+${String(hidden.length)}` }),
      },
      ...node.children.map(render),
    ),
};
