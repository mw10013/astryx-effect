import * as Equal from "effect/Equal";
import * as Match from "effect/Match";
import { createElement, Fragment, lazy, Suspense } from "react";

import type { ChartProps } from "#astryx-effect/Chart.ts";
import { seriesColors } from "#astryx-effect/chartColors.ts";
import type { ValueFormat } from "#astryx-effect/chartFormat.ts";
import { isPrimaryMark, type Mark } from "#astryx-effect/chartMarks.ts";
import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { ICONS } from "#parity/shared/icons.ts";

type AstryxValueFormat = (
  value: number | string | null | undefined,
  locale?: string,
  calendar?: string,
) => string | undefined;

const BYTE_UNITS = [
  "byte",
  "kilobyte",
  "megabyte",
  "gigabyte",
  "terabyte",
  "petabyte",
] as const;

const numeric =
  (format: (n: number, locale?: string) => string): AstryxValueFormat =>
  (value, locale) => {
    if (value === null || value === undefined) return undefined;
    const n = Number(value);
    return Number.isFinite(n) ? format(n, locale) : String(value);
  };

const AstryxChart = lazy(async () => {
  const charts = await import("astryx-charts-source");
  const formatOf = (
    format: ValueFormat | undefined,
  ): AstryxValueFormat | undefined =>
    format === undefined
      ? undefined
      : Match.valueTags(format, {
          currency: ({ _tag, symbol, compact, ...digits }) =>
            compact === false
              ? charts.currency(symbol, { compact, ...digits })
              : charts.currency(symbol),
          percent: () => charts.percent,
          compactNumber: () => charts.compactNumber,
          shortDate: () => charts.shortDate,
          monthYear: () => charts.monthYear,
          number: ({ _tag, ...options }) =>
            numeric((n, locale) =>
              new Intl.NumberFormat(locale, options).format(n),
            ),
          dateTime:
            ({ _tag, ...options }): AstryxValueFormat =>
            (value, locale, calendar) => {
              if (value === null || value === undefined) return undefined;
              const date = new Date(value);
              return Number.isNaN(date.getTime())
                ? String(value)
                : new Intl.DateTimeFormat(locale, {
                    ...options,
                    calendar,
                  }).format(date);
            },
          fileSize: () =>
            numeric((n, locale) => {
              const abs = Math.abs(n);
              const reached = Math.max(
                0,
                BYTE_UNITS.findLastIndex((_, i) => abs >= 1000 ** i),
              );
              const exponent =
                reached < BYTE_UNITS.length - 1 &&
                Math.round((abs / 1000 ** reached) * 10) / 10 >= 1000
                  ? reached + 1
                  : reached;
              return exponent === 0
                ? `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n)} B`
                : new Intl.NumberFormat(locale, {
                    style: "unit",
                    unit: BYTE_UNITS[exponent],
                    unitDisplay: "short",
                    maximumFractionDigits: 1,
                  }).format(n / 1000 ** exponent);
            }),
        });
  /**
   * Each mark's definition. A `series` key becomes `follow()` of the
   * definition made for the mark it names in the same array, so Astryx links
   * the two by identity as its own callers do.
   */
  const defsOf = (
    series: readonly Mark[],
    data: ChartProps["data"],
    xKey: string,
  ) => {
    // Astryx reads its palette from the theme object, which the marker page
    // leaves out, so there each series takes its slot's variable.
    const palette = seriesColors(
      series.filter(isPrimaryMark).map((mark) => mark.color),
    );
    let slot = 0;
    const primary = series.map((mark) => {
      if (!isPrimaryMark(mark)) return undefined;
      const paint = mark.color;
      const color =
        typeof paint === "object"
          ? (_row: unknown, index: number) => paint[index]
          : ICONS === "marker"
            ? palette[slot]
            : paint;
      slot += 1;
      if (mark._tag === "candlestick")
        return charts.candlestick({
          ...mark,
          formatValue: formatOf(mark.formatValue),
        });
      const { key } = mark;
      if (mark._tag === "heatmapGL")
        return charts.heatmapGL({ ...mark, xKey, valueKey: key });
      if (mark._tag === "streamGL")
        return charts.streamGL({
          ...mark,
          color,
          handleRef: (
            handle: {
              push: (x: number, y: number) => void;
              clear: () => void;
            } | null,
          ) => {
            if (handle === null) return;
            handle.clear();
            for (const row of data) {
              const x = row[xKey];
              const y = row[key];
              if (typeof x === "number" && typeof y === "number")
                handle.push(x, y);
            }
          },
        });
      const { _tag, formatValue, ...options } = mark;
      return charts[_tag](key, {
        ...options,
        color,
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
      if (mark._tag === "trendLine") return charts.trendLine(mark.key, mark);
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
      const { grid, axes, series, formatXValue, tooltip, ...props } =
        node.props;
      const defs = defsOf(series, props.data, props.xKey);
      const custom = typeof tooltip === "object" ? tooltip.series : undefined;
      return createElement(charts.Chart, {
        ...props,
        formatXValue: formatOf(formatXValue),
        series: defs,
        tooltip: custom === undefined ? tooltip : false,
        children:
          custom === undefined
            ? undefined
            : createElement(charts.ChartTooltip, {
                ...(typeof tooltip === "object" ? tooltip : {}),
                series: custom.map(
                  (mark) =>
                    defs[series.findIndex((s) => Equal.equals(s, mark))],
                ),
              }),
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
