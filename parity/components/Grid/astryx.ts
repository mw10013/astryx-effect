import { Grid, GridSpan } from "@astryxdesign/core/Grid";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Grid: (node, render) =>
    createElement(loose(Grid), node.props, ...node.children.map(render)),
  GridSpan: (node, render) =>
    createElement(loose(GridSpan), node.props, ...node.children.map(render)),
};
