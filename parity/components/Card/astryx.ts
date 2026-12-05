import { Card } from "@astryxdesign/core/Card";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Card: (node, render) =>
    createElement(loose(Card), node.props, ...node.children.map(render)),
};
