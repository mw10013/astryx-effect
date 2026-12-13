import { createElement, lazy, Suspense } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";

/** Astryx's `ChartSwatch`, loaded from its source when a case draws. */
const AstryxChartSwatch = lazy(async () => {
  const charts = await import("astryx-charts-source");
  return {
    default: ({ node }: { readonly node: NodeOf<"ChartSwatch"> }) =>
      createElement(charts.ChartSwatch, node.props),
  };
});

export const renderers: Renderers = {
  ChartSwatch: (node) =>
    createElement(
      Suspense,
      { fallback: null },
      createElement(AstryxChartSwatch, { node }),
    ),
};
