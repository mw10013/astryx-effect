import { createElement, lazy, Suspense } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";

/** Astryx's `ChartLegend`, loaded from its source when a case draws. */
const AstryxChartLegend = lazy(async () => {
  const charts = await import("astryx-charts-source");
  return {
    default: ({ node }: { readonly node: NodeOf<"ChartLegend"> }) =>
      createElement(charts.ChartLegend, node.props),
  };
});

export const renderers: Renderers = {
  ChartLegend: (node) =>
    createElement(
      Suspense,
      { fallback: null },
      createElement(AstryxChartLegend, { node }),
    ),
};
