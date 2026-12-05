import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  VisuallyHidden: (node, render) =>
    createElement(
      loose(VisuallyHidden),
      { ...node.props },
      ...node.children.map(render),
    ),
};
