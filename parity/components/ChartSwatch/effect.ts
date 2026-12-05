import { ChartSwatch } from "#astryx-effect/ChartSwatch.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ChartSwatch: (h, node) => ChartSwatch(h, node.props),
};
