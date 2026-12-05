import { Center } from "@astryxdesign/core/Center";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Center: (node, render) =>
    createElement(loose(Center), node.props, ...node.children.map(render)),
};
