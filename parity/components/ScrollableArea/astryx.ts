import { ScrollableArea } from "@astryxdesign/core/ScrollableArea";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ScrollableArea: (node, render) =>
    createElement(
      loose(ScrollableArea),
      node.props,
      ...node.children.map(render),
    ),
  ScrollableAreaLines: ({ props: { count, nowrap } }) =>
    createElement(
      "div",
      null,
      ...Array.from({ length: count }, (_, index) =>
        createElement(
          "p",
          {
            key: index,
            style: {
              margin: 0,
              whiteSpace: nowrap === true ? "nowrap" : undefined,
            },
          },
          `Line ${String(index + 1)}: a deploy finished on the staging stage`,
        ),
      ),
    ),
};
