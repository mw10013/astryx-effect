import { createElement, Fragment, lazy, Suspense } from "react";

import type { ValueFormat } from "#astryx-effect/chartFormat.ts";
import { isPrimaryMark, type Mark } from "#astryx-effect/chartMarks.ts";
import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";

const AstryxChart = lazy(async () => {
  const charts = await import("astryx-charts-source");
  const formatOf = (format: ValueFormat | undefined) =>
    format === undefined
      ? undefined
      : format._tag === "currency"
        ? charts.currency(format.symbol)
        : charts[format._tag];
  /**
   * Each mark's definition. A `series` key becomes `follow()` of the
   * definition made for the mark it names in the same array, so Astryx links
   * the two by identity as its own callers do.
   */
  const defsOf = (series: readonly Mark[]) => {
    const primary = series.map((mark) => {
      if (!isPrimaryMark(mark)) return undefined;
      const { _tag, key, formatValue, ...options } = mark;
      return charts[_tag](key, {
        ...options,
        formatValue: formatOf(formatValue),
      });
    });
    const follow = (tag: "line" | "bar", key: string | undefined) => {
      const owner =
        primary[
          series.findIndex(
            (mark) =>
              isPrimaryMark(mark) && mark._tag === tag && mark.key === key,
          )
        ];
      return owner === undefined ? undefined : charts.follow(owner);
    };
    return series.map((mark, i) => {
      if (isPrimaryMark(mark)) return primary[i];
      const { _tag, ...options } = mark;
      if (_tag === "referenceLine") return charts.referenceLine(options);
      if (_tag === "errorBar")
        return charts.errorBar({
          ...options,
          series: follow("bar", mark.series),
        });
      return charts.band({ ...options, series: follow("line", mark.series) });
    });
  };
  return {
    default: ({ node }: { readonly node: NodeOf<"Chart"> }) => {
      const { grid, axes, series, formatXValue, ...props } = node.props;
      return createElement(charts.Chart, {
        ...props,
        formatXValue: formatOf(formatXValue),
        series: defsOf(series),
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
