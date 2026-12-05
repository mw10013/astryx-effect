import { Text } from "@astryxdesign/core/Text";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Text: (node, render) =>
    createElement(loose(Text), node.props, ...node.children.map(render)),
};
