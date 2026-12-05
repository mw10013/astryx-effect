import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  AspectRatio: (node, render) =>
    createElement(loose(AspectRatio), node.props, ...node.children.map(render)),
  AspectRatioImage: (node) => createElement("img", node.props),
};
