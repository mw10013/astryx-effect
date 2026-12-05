import { Heading } from "@astryxdesign/core/Heading";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Heading: (node, render) =>
    createElement(loose(Heading), node.props, ...node.children.map(render)),
};
