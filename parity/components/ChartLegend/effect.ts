import { ChartLegend } from "#astryx-effect/ChartLegend.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ChartLegend: (h, node) => ChartLegend(h, node.props) ?? h.text(""),
};
