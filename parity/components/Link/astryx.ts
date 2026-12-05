import { Link } from "@astryxdesign/core/Link";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Link: (node, render) =>
    createElement(loose(Link), node.props, ...node.children.map(render)),
};
