import { HStack } from "@astryxdesign/core/HStack";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  HStack: (node, render) =>
    createElement(loose(HStack), node.props, ...node.children.map(render)),
};
