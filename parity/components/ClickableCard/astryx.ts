import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ClickableCard: (node, render) =>
    createElement(
      loose(ClickableCard),
      node.props,
      ...node.children.map(render),
    ),
};
