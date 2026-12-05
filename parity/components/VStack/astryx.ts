import { VStack } from "@astryxdesign/core/VStack";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  VStack: (node, render) =>
    createElement(loose(VStack), node.props, ...node.children.map(render)),
};
