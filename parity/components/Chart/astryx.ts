import { createElement, Fragment, lazy, Suspense } from "react";

import type { ValueFormat } from "#astryx-effect/chartFormat.ts";
import type { Mark } from "#astryx-effect/chartMarks.ts";
import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";

/**
 * Astryx's `Chart`, loaded from its source when a case draws, so the vitest run
 * that loads every renderer never reads the charts source.
 */
const AstryxChart = lazy(async () => {
  const charts = await import("astryx-charts-source");
  const formatOf = (format: ValueFormat | undefined) =>
    format === undefined
      ? undefined
      : format._tag === "currency"
        ? charts.currency(format.symbol)
        : charts[format._tag];
  const markOf = ({ _tag, key, formatValue, ...options }: Mark) =>
    charts[_tag](key, { ...options, formatValue: formatOf(formatValue) });
  return {
    default: ({ node }: { readonly node: NodeOf<"Chart"> }) => {
      const { grid, axes, series, formatXValue, ...props } = node.props;
      return createElement(charts.Chart, {
        ...props,
        formatXValue: formatOf(formatXValue),
        series: series.map(markOf),
        grid:
          grid === undefined
            ? undefined
            : createElement(charts.ChartGrid, grid),
        axes:
          axes === undefined
            ? undefined
            : createElement(
                Fragment,
                null,
                ...axes.map((axis) =>
                  createElement(charts.ChartAxis, {
                    key: axis.position,
                    ...axis,
                    formatTick: formatOf(axis.formatTick),
                  }),
                ),
              ),
      });
    },
  };
});

export const renderers: Renderers = {
  Chart: (node) =>
    createElement(
      Suspense,
      { fallback: null },
      createElement(AstryxChart, { node }),
    ),
};
