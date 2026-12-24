// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChartAxis`, ported from `@astryxdesign/charts`
 * 0.7.35-canary.gdc97b22 `ChartAxis.tsx`: tick labels on one edge of the plot,
 * its edge line, and optional tick marks. Astryx's axis is a child element of
 * `Chart`; here it is an entry of `Chart`'s `axes` prop, this config, and
 * `Chart` draws it: the edge line in the plot's axis layer, the labels above
 * it.
 *
 * Labels thin to fit as Astryx's do: to `maxTicks`, or else to the measured
 * width over the widest label, keeping the first and last. Before the width
 * is measured, only `maxTicks` thins them. A label's offset is Astryx's
 * `translateX` in pixels once measured, and before that a fraction of the
 * plot, a percentage of the SVG's width, so it lands without one.
 *
 * `formatTick` takes a `ValueFormat` from `chartFormat.ts`, where Astryx
 * takes a function; without it a tick shows `String(value)`, or its category.
 */

import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import { characterCount, truncateCharacters } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import type * as Html from "effect/ui/html/Html";

import { formatValueText, ValueFormat } from "./chartFormat.ts";
import { safeTickCount } from "./ChartGrid.ts";
import type { Layout } from "./chartLayout.ts";
import { classOf, type OmittedProps } from "./internal.ts";

export const ChartAxisPosition = Schema.Literals([
  "top",
  "right",
  "bottom",
  "left",
]);
export type ChartAxisPosition = typeof ChartAxisPosition.Type;

export const ChartAxisProps = Schema.Struct({
  position: ChartAxisPosition,
  /** About how many ticks; d3 picks the final count. Default 5. */
  tickCount: Schema.optional(Schema.Number),
  /** At most this many labels, keeping the first and last; wins over the fit. */
  maxTicks: Schema.optional(Schema.Number),
  /** Each tick's text. */
  formatTick: Schema.optional(ValueFormat),
  /** Cuts labels to this many characters, with "…". */
  truncate: Schema.optional(Schema.Number),
  /** Slides ticks to their new places. Default `true`. */
  animated: Schema.optional(Schema.Boolean),
  /** The edge line. Default `true` at the bottom, `false` elsewhere. */
  showAxisLine: Schema.optional(Schema.Boolean),
  /** A tick mark at each label; turns the edge line on. Default `false`. */
  showTicks: Schema.optional(Schema.Boolean),
});
export type ChartAxisProps = typeof ChartAxisProps.Type;

export const ChartAxisOmittedProps = {} as const satisfies OmittedProps;

// Copied from Astryx's charts 0.7.35-canary.gdc97b22 `ChartAxis.tsx`.
const styles = stylex.create({
  axisLine: {
    stroke: colorVars["--color-text-primary"],
    strokeWidth: 1,
  },
  tickMark: {
    stroke: colorVars["--color-text-primary"],
    strokeWidth: 1,
  },
  leftLabel: {
    textAnchor: { default: "end", ":dir(rtl)": "start" },
  },
  rightLabel: {
    textAnchor: { default: "start", ":dir(rtl)": "end" },
  },
});

const TICK_SIZE = 6;
const LABEL_GAP = 4;
const LABEL_LINE = 12;
const LABEL_HEIGHT = 18;

export interface ChartTick {
  /** Keys the tick: its value, which two labels can share once formatted. */
  readonly key: string;
  /** Along the axis: plot units for x (`W` wide), pixels for y. */
  readonly offset: number;
  readonly label: string;
}

const isHorizontal = (position: ChartAxisPosition) =>
  position === "top" || position === "bottom";

/**
 * Keeps at most `cap` ticks: every `step`-th from the first, then the last,
 * which replaces the kept tick before it when that one sits closer than a
 * step.
 */
const thinTicks = <T>(ticks: readonly T[], cap: number): readonly T[] => {
  if (ticks.length <= cap) return ticks;
  if (cap < 2) return ticks.slice(0, Math.max(0, cap));
  const step = Math.ceil(ticks.length / cap);
  const last = ticks.length - 1;
  const kept = ticks.filter((_, i) => i % step === 0 && last - i >= step);
  const lastTick = ticks[last];
  return lastTick === undefined ? kept : [...kept, lastTick];
};

/** The axis' ticks, thinned to fit as Astryx's `ChartAxis` thins them. */
export const axisTicks = (
  layout: Layout,
  props: ChartAxisProps,
): readonly ChartTick[] => {
  const { x, y, width, plotWidth, plotHeight } = layout;
  const horizontal = isHorizontal(props.position);
  const count = safeTickCount(props.tickCount);
  const format = (value: number | string) => {
    const text = formatValueText(value, props.formatTick);
    if (props.truncate === undefined || props.truncate === 0) return text;
    const cut = truncateCharacters(text, props.truncate, "");
    return cut === text ? text : `${cut}…`;
  };
  const scale = horizontal && x._tag === "linear" ? x : y;
  const ticks: readonly ChartTick[] =
    horizontal && x._tag === "band"
      ? x.domain.map((value) => ({
          key: value,
          offset: (x.at(value) ?? 0) + x.bandwidth / 2,
          label: format(value),
        }))
      : scale.ticks(count).map((value) => ({
          key: String(value),
          offset: scale.at(value),
          label: format(value),
        }));
  const fit =
    ticks.length <= 1
      ? undefined
      : horizontal
        ? width === null || plotWidth <= 0
          ? undefined
          : Math.max(
              1,
              Math.floor(
                plotWidth /
                  (ticks.reduce(
                    (widest, tick) =>
                      Math.max(widest, characterCount(tick.label)),
                    1,
                  ) *
                    7 +
                    16),
              ),
            )
        : plotHeight > 0
          ? Math.max(1, Math.floor(plotHeight / LABEL_HEIGHT))
          : undefined;
  const cap = props.maxTicks ?? fit;
  return cap !== undefined && cap > 0 && ticks.length > cap
    ? thinTicks(ticks, cap)
    : ticks;
};

/**
 * The axis' edge line in plot units, for `Chart`'s axis layer, or nothing.
 * At the bottom of a domain that spans zero, it marks zero.
 */
export const ChartAxisLine = <M>(
  h: Html.H<M>,
  layout: Layout,
  props: ChartAxisProps,
): Html.SvgElement<M, never, SVGLineElement, "line"> | undefined => {
  const { position } = props;
  const showTicks = props.showTicks === true;
  if (!(props.showAxisLine ?? position === "bottom") && !showTicks)
    return undefined;
  const { y, plotWidth, plotHeight, width } = layout;
  const [lo, hi] = y.domain;
  const zero = position === "bottom" && lo < 0 && hi > 0 ? y.at(0) : plotHeight;
  const at = {
    top: [0, plotWidth, 0, 0],
    bottom: [0, plotWidth, zero, zero],
    left: [0, 0, 0, plotHeight],
    right: [plotWidth, plotWidth, 0, plotHeight],
  }[position];
  return h.line.class(classOf(styles.axisLine)).attrs({
    x1: String(at[0]),
    x2: String(at[1]),
    y1: String(at[2]),
    y2: String(at[3]),
    "vector-effect": width === null ? "non-scaling-stroke" : undefined,
  });
};

/**
 * A plot-unit x as CSS: pixels once measured, else that fraction of the
 * plot, which is the chart's SVG's width.
 */
const cssX = (layout: Layout, x: number) =>
  layout.width === null ? `${String(x * 100)}%` : `${String(x)}px`;

/** The axis' labels and tick marks, in the plot's margin-translated frame. */
export const ChartAxis = <M>(
  h: Html.H<M>,
  layout: Layout,
  props: ChartAxisProps,
): Html.SvgElement<M, never, SVGGElement, "g"> => {
  const { position } = props;
  const horizontal = isHorizontal(position);
  const transition =
    props.animated === false
      ? undefined
      : "transform 150ms linear, opacity 150ms ease";
  const limit = horizontal ? layout.plotWidth : layout.plotHeight;
  const tickMark = (attrs: { readonly x2?: string; readonly y2?: string }) =>
    props.showTicks === true
      ? h.line.class(classOf(styles.tickMark)).attrs(attrs)
      : undefined;
  const ticks = axisTicks(layout, props).map(({ key, offset, label }) => {
    const isVisible =
      horizontal && layout.width === null
        ? offset >= 0 && offset <= 1
        : offset >= -10 && offset <= limit + 10;
    const style = {
      transform: horizontal
        ? `translateX(${cssX(layout, offset)})`
        : `translateY(${String(offset)}px)`,
      transition,
      opacity: isVisible ? "1" : "0",
    };
    if (horizontal) {
      const below = position === "bottom";
      return h.g
        .key(key)
        .style(style)
        .children(
          tickMark({ y2: String(below ? TICK_SIZE : -TICK_SIZE) }),
          h.svgText
            .attrs({
              y: String(
                below ? TICK_SIZE + LABEL_LINE : -(TICK_SIZE + LABEL_GAP),
              ),
              "text-anchor": "middle",
              fill: "var(--color-text-secondary)",
              "font-size": "12",
            })
            .children(label),
        );
    }
    const left = position === "left";
    return h.g
      .key(key)
      .style(style)
      .children(
        tickMark({ x2: String(left ? -TICK_SIZE : TICK_SIZE) }),
        h.svgText
          .class(classOf(left ? styles.leftLabel : styles.rightLabel))
          .attrs({
            x: String(left ? -(TICK_SIZE + LABEL_GAP) : TICK_SIZE + LABEL_GAP),
            dy: "0.32em",
            fill: "var(--color-text-secondary)",
            "font-size": "12",
          })
          .children(label),
      );
  });
  const group = h.g.attrs({ role: "group", "aria-label": `${position} axis` });
  const placed =
    position === "bottom"
      ? group.attr("transform", `translate(0,${String(layout.plotHeight)})`)
      : position === "right"
        ? layout.width === null
          ? group.style({
              transform: `translateX(${cssX(layout, layout.plotWidth)})`,
            })
          : group.attr("transform", `translate(${String(layout.plotWidth)},0)`)
        : group;
  return placed.children(...ticks);
};
