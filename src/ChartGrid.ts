// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChartGrid`, ported from `@astryxdesign/charts`
 * 0.7.35-canary.gdc97b22 `ChartGrid.tsx`: lines behind the marks at the y
 * ticks, and with `vertical` at the x ticks or band centers. Astryx's grid is a
 * child element of `Chart`; here it is `Chart`'s `grid` prop, this config, and
 * `Chart` draws it in the plot's grid layer.
 */

import { borderVars, colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import type * as Html from "effect/ui/html/Html";

import type { Layout } from "./chartLayout.ts";
import { classOf, type OmittedProps } from "./internal.ts";

export const ChartGridProps = Schema.Struct({
  /** Lines at the y ticks. Default `true`. */
  horizontal: Schema.optional(Schema.Boolean),
  /** Lines at the x ticks or band centers. Default `false`. */
  vertical: Schema.optional(Schema.Boolean),
  /** About how many lines per axis; match the axes' `tickCount`. Default 5. */
  tickCount: Schema.optional(Schema.Number),
});
export type ChartGridProps = typeof ChartGridProps.Type;

export const ChartGridOmittedProps = {} as const satisfies OmittedProps;

// Copied from Astryx's charts 0.7.35-canary.gdc97b22 `ChartGrid.tsx`.
const styles = stylex.create({
  gridLine: {
    stroke: colorVars["--color-border"],
    strokeWidth: borderVars["--border-width"],
  },
});

/**
 * d3 targets about `count` ticks and allocates that many, so a count is
 * clamped to a sane integer; one that is not finite or is negative is 5.
 */
export const safeTickCount = (count: number | undefined) =>
  count !== undefined && Number.isFinite(count) && count >= 0
    ? Math.min(Math.floor(count), 1000)
    : 5;

/**
 * The grid's lines in plot units (`W` by the plot height), for `Chart`'s
 * grid layer. The y = 0 line is left to the axis.
 */
export const ChartGrid = <M>(
  h: Html.H<M>,
  layout: Layout,
  props: ChartGridProps,
): readonly Html.SvgElement<M, never, SVGLineElement, "line">[] => {
  const { x, y, plotWidth, plotHeight, width } = layout;
  const count = safeTickCount(props.tickCount);
  const gridLine = (x1: number, x2: number, y1: number, y2: number) =>
    h.line.class(classOf(styles.gridLine)).attrs({
      x1: String(x1),
      x2: String(x2),
      y1: String(y1),
      y2: String(y2),
      "vector-effect": width === null ? "non-scaling-stroke" : undefined,
    });
  const yBand = layout.yBand;
  const horizontalAt =
    props.horizontal === false
      ? []
      : yBand === undefined
        ? y
            .ticks(count)
            .filter((tick) => tick !== 0)
            .map((tick) => y.at(tick))
        : yBand.domain.map(
            (value) => (yBand.at(value) ?? 0) + yBand.bandwidth / 2,
          );
  const verticalAt =
    props.vertical === true
      ? x._tag === "band"
        ? x.domain.map((value) => (x.at(value) ?? 0) + x.bandwidth / 2)
        : x.ticks(count).map((tick) => x.at(tick))
      : [];
  return [
    ...horizontalAt.map((pos) => gridLine(0, plotWidth, pos, pos)),
    ...verticalAt.map((pos) => gridLine(pos, pos, 0, plotHeight)),
  ];
};
