import { Grid } from "#astryx-effect/Grid.ts";
import { GridSpan } from "#astryx-effect/GridSpan.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Grid: (h, node, render) =>
    Grid(h, node.props).children(...node.children.map(render)),
  GridSpan: (h, node, render) =>
    GridSpan(h, node.props).children(...node.children.map(render)),
};
