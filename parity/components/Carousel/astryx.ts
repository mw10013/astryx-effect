import { Carousel } from "@astryxdesign/core/Carousel";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Carousel: (node, render) =>
    createElement(loose(Carousel), node.props, ...node.children.map(render)),
};
