// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Chart`, ported from `@astryxdesign/charts` 0.1.9 `Chart.tsx`,
 * to an Effect UI component: marks against one x and one y scale, a grid
 * below them and axes above, in Astryx's SVG.
 *
 * Astryx measures its root and draws nothing until it has a width. This
 * chart draws at once: `chartLayout.ts` lays x out in fractions of the plot
 * until a mount on the root reports the width (`MeasuredWidth`), so the
 * server's HTML and the first paint are already the chart. The grid, the
 * marks and the axis lines each sit in a nested `<svg>` whose `viewBox` is
 * the plot in those units, stretched over the plot's width; once measured,
 * the units are pixels, the `viewBox` maps them one to one, and the numbers
 * are Astryx's. Before that, strokes keep their width with
 * `vector-effect="non-scaling-stroke"`, dots are round-capped zero-length
 * paths, which stay round under the stretch, and bars draw square corners,
 * since their radius clamps to a fraction of a pixel.
 *
 * The props are data: marks come from `line()`, `area()`, `bar()` and
 * `dot()` in `chartMarks.ts`, and the grid and the axes are `ChartGrid`'s
 * and `ChartAxis`'s props, where Astryx takes their elements.
 *
 * With `tooltip`, the chart owns hover: a transparent column per point, the
 * stretch of x where that point is the nearest, sends `Hovered` as the
 * pointer enters it, and the plot sends `Left` as the pointer leaves, so
 * the message log shows each change of the hovered point and a caller
 * wires nothing. `ChartTooltip.ts` draws what the hovered point shows.
 *
 * Left out: the legend, the title and subtitle, the hidden data table and
 * the value formatters, which come in the later phases of #69.
 */

import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import { ChartAxis, ChartAxisLine, ChartAxisProps } from "./ChartAxis.ts";
import { ChartGrid, ChartGridProps } from "./ChartGrid.ts";
import {
  ChartDomain,
  ChartMarginInput,
  ChartRow,
  hoverColumns,
  isDrawn,
  type Layout,
  layout,
  type SeriesLayout,
  YBaseline,
} from "./chartLayout.ts";
import { Mark } from "./chartMarks.ts";
import {
  ChartHover,
  ChartTooltipCard,
  ChartTooltipMarks,
  ChartTooltipProps,
} from "./ChartTooltip.ts";
import {
  elementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
} from "./internal.ts";

export const ChartProps = Schema.Struct({
  /** Rows to draw: the x field and each series' field. */
  data: Schema.Array(ChartRow),
  /** The field each row's x is read from. */
  xKey: Schema.String,
  /** The marks, drawn in order against the shared scales. */
  series: Schema.Array(Mark),
  /** Height in pixels. Not finite or negative is 0. Default 300. */
  height: Schema.optional(Schema.Number),
  /** The plot's inset, merged over 24, 24, 32 and 48 from the top. */
  margin: Schema.optional(ChartMarginInput),
  yBaseline: Schema.optional(YBaseline),
  /** An exact y domain: no baseline, headroom or rounding. */
  yDomain: Schema.optional(ChartDomain),
  /** An exact x domain for numeric x, kept with no data. */
  xDomain: Schema.optional(ChartDomain),
  /** Lines behind the marks. */
  grid: Schema.optional(ChartGridProps),
  /** Axes above the marks, one per edge used. */
  axes: Schema.optional(Schema.Array(ChartAxisProps)),
  /** The hovered row's values in a card, with a crosshair. Default `false`. */
  tooltip: Schema.optional(Schema.Union([Schema.Boolean, ChartTooltipProps])),
});
export type ChartProps = typeof ChartProps.Type;

const later = (what: string) =>
  ({
    rule: "out-of-scope",
    reason: `${what} comes in a later phase of the charts port (#69).`,
  }) as const;

export const ChartOmittedProps = {
  formatXValue: later("The x value's format"),
  legend: later("The legend"),
  title: later("The title"),
  subtitle: later("The subtitle"),
  interactions: {
    rule: "react-runtime",
    reason: "React elements over the plot; props here are data.",
  },
  xstyle: {
    rule: "out-of-scope",
    reason: "Props here are data; style the element around the chart.",
  },
  children: {
    rule: "react-runtime",
    reason: "React SVG content; props here are data.",
  },
  className: sharedOmissions.className,
  style: sharedOmissions.style,
  ref: sharedOmissions.ref,
} as const satisfies OmittedProps;

const ChartMessage = UiSchema.TaggedEnum({
  MeasuredWidth: { width: Schema.Number },
  /** The pointer moved onto the column where this point is the nearest. */
  Hovered: { hover: ChartHover },
  /** The pointer left the plot. */
  Left: {},
});

/** Reports the chart root's content width on each resize. */
export const MeasureChartWidth = Mount.makeStream(
  "Chart.MeasureWidth",
  {},
  (root: HTMLElement) =>
    Stream.callback<number>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const observer = new ResizeObserver(([entry]) => {
            if (entry !== undefined)
              Queue.offerUnsafe(queue, entry.contentRect.width);
          });
          observer.observe(root);
          return observer;
        }),
        (observer) =>
          Effect.sync(() => {
            observer.disconnect();
          }),
      ),
    ).pipe(Stream.changes),
);

// Copied from Astryx's charts 0.1.9 `Chart.tsx`.
const styles = stylex.create({
  container: {
    width: "100%",
  },
});

const LINE_STROKE_WIDTH = 2;
const LINE_DOT_RADIUS = 3;
const AREA_OPACITY = 0.3;
const AREA_STROKE_WIDTH = 2;
const DOT_OPACITY = 0.8;

const lineList = new Intl.ListFormat("en", {
  style: "long",
  type: "conjunction",
});

/** Astryx's name for a chart with no title. */
const accessibleLabel = (props: ChartProps) =>
  props.series.length === 0
    ? "Chart"
    : `Chart of ${lineList.format(props.series.map((mark) => mark.label ?? mark.key))} by ${props.xKey}`;

/**
 * One layer of the plot: a nested `<svg>` over the plot's box whose
 * `viewBox` is the plot in layout units. The grid and the axis lines
 * overflow it, so a line on the edge keeps its full width; the marks clip to it.
 */
const plotLayer = <M>(
  h: Html.H<M>,
  plot: Layout,
  overflow: "visible" | "hidden",
) =>
  h.svg.attrs({
    x: "0",
    y: "0",
    height: String(plot.plotHeight),
    viewBox: `0 0 ${String(plot.plotWidth)} ${String(plot.plotHeight)}`,
    width: "100%",
    preserveAspectRatio: "none",
    overflow,
  });

type SeriesOf<Tag extends SeriesLayout["_tag"]> = Extract<
  SeriesLayout,
  { readonly _tag: Tag }
>;

/** A mark's opacity in `[0, 1]`, or `fallback` when it is not finite. */
const unitOr = (value: number | undefined, fallback: number) =>
  value !== undefined && Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : fallback;

/**
 * A dot at a point: Astryx's `<circle>` once measured, and before that a
 * round-capped zero-length path, which stays round under the stretch.
 */
const point = <M>(
  h: Html.H<M>,
  plot: Layout,
  { x, y }: { readonly x: number; readonly y: number },
  radius: number,
  color: string,
) =>
  plot.width === null
    ? h.path.attrs({
        d: `M${String(x)},${String(y)}h0`,
        stroke: color,
        "stroke-width": String(radius * 2),
        "stroke-linecap": "round",
        "vector-effect": "non-scaling-stroke",
      })
    : h.circle.attrs({
        cx: String(x),
        cy: String(y),
        r: String(radius),
        fill: color,
      });

/** A stroke of `width` pixels along `d`, which keeps its width before measuring. */
const stroke = <M>(
  h: Html.H<M>,
  plot: Layout,
  d: string,
  color: string,
  width: number,
) =>
  h.path.attrs({
    d,
    fill: "none",
    stroke: color,
    "stroke-width": String(width),
    "vector-effect": plot.width === null ? "non-scaling-stroke" : undefined,
  });

const lineMark = <M>(h: Html.H<M>, plot: Layout, series: SeriesOf<"line">) => {
  const { mark, color, path, points } = series;
  const strokeWidth =
    mark.strokeWidth !== undefined && Number.isFinite(mark.strokeWidth)
      ? Math.max(0, mark.strokeWidth)
      : LINE_STROKE_WIDTH;
  return h.g.children(
    stroke(h, plot, path, color, strokeWidth),
    ...(mark.dots === true
      ? points
          .filter(isDrawn)
          .map((at) => point(h, plot, at, LINE_DOT_RADIUS, color))
      : []),
  );
};

/**
 * An area's fill, flat or fading to transparent at the bottom through a
 * gradient whose id is the chart's own, and its top edge.
 */
const areaMark = <M>(
  h: Html.H<M>,
  plot: Layout,
  series: SeriesOf<"area">,
  index: number,
) => {
  const { mark, color, area, path } = series;
  const opacity = String(unitOr(mark.opacity, AREA_OPACITY));
  const gradientId = h.id("chart-area-gradient", index);
  return h.g.children(
    ...(mark.gradient === true
      ? [
          h.defs.children(
            h.linearGradient
              .id(gradientId)
              .attrs({ x1: "0", y1: "0", x2: "0", y2: "1" })
              .children(
                h.stop.attrs({
                  offset: "0%",
                  "stop-color": color,
                  "stop-opacity": opacity,
                }),
                h.stop.attrs({
                  offset: "100%",
                  "stop-color": color,
                  "stop-opacity": "0",
                }),
              ),
          ),
          h.path.attrs({
            d: area,
            fill: `url(#${gradientId})`,
            "fill-opacity": "1",
            stroke: "none",
          }),
        ]
      : [
          h.path.attrs({
            d: area,
            fill: color,
            "fill-opacity": opacity,
            stroke: "none",
          }),
        ]),
    mark.stroke === false
      ? undefined
      : stroke(h, plot, path, color, AREA_STROKE_WIDTH),
  );
};

const barMark = <M>(h: Html.H<M>, series: SeriesOf<"bar">) =>
  h.g
    .attr("opacity", String(unitOr(series.mark.opacity, 1)))
    .children(
      ...series.bars.map(({ d }) => h.path.attrs({ d, fill: series.color })),
    );

const dotMark = <M>(h: Html.H<M>, plot: Layout, series: SeriesOf<"dot">) => {
  const opacity = String(unitOr(series.mark.opacity, DOT_OPACITY));
  return h.g.children(
    ...series.points
      .filter(isDrawn)
      .map((at) =>
        point(h, plot, at, series.radius, series.color).attr(
          "opacity",
          opacity,
        ),
      ),
  );
};

/** One series in Astryx's markup: its own `<g>`, in a `<g>` per series. */
const seriesMark =
  <M>(h: Html.H<M>, plot: Layout) =>
  (series: SeriesLayout, index: number) =>
    h.g.children(
      Match.valueTags(series, {
        line: (line) => lineMark(h, plot, line),
        area: (area) => areaMark(h, plot, area, index),
        bar: (bar) => barMark(h, bar),
        dot: (dot) => dotMark(h, plot, dot),
      }),
    );

/**
 * A chart of `data` with Astryx's look: one series per mark, against one x
 * scale (a band for categories, linear for numbers) and one y scale.
 */
export const Chart = Html.component({
  name: "AstryxChart",
  props: ChartProps,
  model: Schema.Struct({
    width: Schema.NullOr(Schema.Number),
    hovered: Schema.NullOr(ChartHover),
  }),
  message: ChartMessage,
  restore: false,
}).make({
  init: () => ({ width: null, hovered: null }),
  update: {
    MeasuredWidth: ($, { width }) => $.evolve({ width: () => width }),
    Hovered: ($, { hover }) => $.evolve({ hovered: () => hover }),
    Left: ($) => $.evolve({ hovered: () => null }),
  },
  view: (h, model) => {
    const { props } = h;
    const plot = layout(props, model.width);
    const axes = props.axes ?? [];
    const tooltip =
      props.tooltip === true
        ? {}
        : props.tooltip === false
          ? undefined
          : props.tooltip;
    const hovered = tooltip === undefined ? null : model.hovered;
    const axisLines = axes.flatMap((axis) => {
      const axisLine = ChartAxisLine(h, plot, axis);
      return axisLine === undefined ? [] : [axisLine];
    });
    return withStyleX(elementOf(h, "div"), styles.container)
      .onMount(
        MeasureChartWidth().pipe(
          Mount.map((width) => ChartMessage.MeasuredWidth({ width })),
        ),
      )
      .children(
        h.svg
          .attrs({
            role: "img",
            height: String(plot.height),
            "aria-label": accessibleLabel(props),
          })
          .style({
            width: `calc(100% - ${String(plot.margin.left + plot.margin.right)}px)`,
            marginLeft: `${String(plot.margin.left)}px`,
            overflow: "visible",
          })
          .children(
            h.g
              .attr("transform", `translate(0,${String(plot.margin.top)})`)
              .children(
                props.grid === undefined
                  ? undefined
                  : plotLayer(h, plot, "visible").children(
                      ...ChartGrid(h, plot, props.grid),
                    ),
                plotLayer(h, plot, "hidden").children(
                  ...plot.series.map(seriesMark(h, plot)),
                ),
                axisLines.length === 0
                  ? undefined
                  : plotLayer(h, plot, "visible").children(...axisLines),
                ...axes.map((axis) => ChartAxis(h, plot, axis)),
                tooltip === undefined
                  ? undefined
                  : plotLayer(h, plot, "hidden")
                      .on("pointerleave", ChartMessage.Left())
                      .children(
                        ...hoverColumns(plot).map(({ index, series, x0, x1 }) =>
                          h.rect
                            .attrs({
                              x: String(x0),
                              y: "0",
                              width: String(x1 - x0),
                              height: String(plot.plotHeight),
                              fill: "transparent",
                            })
                            .on(
                              "pointerenter",
                              ChartMessage.Hovered({
                                hover: { index, series },
                              }),
                            ),
                        ),
                      ),
                tooltip === undefined || hovered === null
                  ? undefined
                  : plotLayer(h, plot, "visible").children(
                      ...ChartTooltipMarks(h, plot, props, hovered, tooltip),
                    ),
              ),
          ),
        tooltip === undefined || hovered === null
          ? undefined
          : ChartTooltipCard(h, plot, props, hovered, tooltip),
      );
  },
});
