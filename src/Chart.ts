// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Chart`, ported from `@astryxdesign/charts` 0.7.24-canary.ge73b067
 * `Chart.tsx`, to an Effect UI component: marks against one x and one y scale,
 * a grid below them and axes above, in Astryx's SVG.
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
 * since their radius clamps to a fraction of a pixel. An error bar's caps turn
 * upright: a stroke as tall as the bar's stroke is wide, drawn `capWidth`
 * wide. A reference line's label is text, which must not stretch: it sits
 * after the marks in the frame the axis labels use, its x a CSS `clamp()` of
 * the plot's width. On a numeric x, the measured scale insets its ends by the
 * dots' radius, so the label, like the marks, moves by up to that once measured.
 *
 * The props are data: marks come from `line()`, `area()`, `bar()`, `dot()`,
 * `referenceLine()`, `errorBar()` and `band()` in `chartMarks.ts`, and the
 * grid and the axes are `ChartGrid`'s and `ChartAxis`'s props, where Astryx
 * takes their elements. As in Astryx, the utility marks, a reference line, an
 * error bar and a band, are left out of the image's name and the data table.
 *
 * With `tooltip`, the chart owns the active point: a transparent column per
 * point, the stretch of x where that point is the nearest, sends `Hovered`
 * as the pointer enters it, and the plot sends `Left` as the pointer leaves,
 * so the message log shows each change of the active point and a caller
 * wires nothing. `ChartTooltip.ts` draws what the active point shows. Once
 * measured, a chart whose primary series are all dots is in Astryx's point
 * mode: one transparent rect over the plot takes the pointer in place of the
 * columns, and its `TrackPointer` mount picks as Astryx does, from the
 * pointer's native type, buttons and pressure. A hovering mouse or pen makes
 * the nearest dot within its radius plus 8px active, and none beyond every
 * reach; a touch or a pen in contact makes the row of the column under it
 * active.
 *
 * With `tooltip`, the chart's image also takes focus, with Astryx's focus
 * ring, and the keyboard moves the same active point, which Astryx's
 * pointer-only tooltip has no way to do: ArrowRight and ArrowLeft step to the
 * next and previous point, the first ArrowRight picking the first, and Home
 * and End to the first and last. A row chart steps through its columns' points,
 * a point-mode chart through its dots by x. Escape, or focus leaving, clears a
 * point the keyboard picked, and a polite live region reads out the card's
 * text each time a key moves it.
 *
 * With `isPointPressable`, the same columns take a pointer cursor, and a
 * click on one emits `ChartEvents.PressedPoint` with the row's index in
 * `data` and its x value as it is, where Astryx takes `interactions`
 * children. A parent maps it with `onEmit`, say to open a page filtered to
 * the pressed category. The columns are drawn without `tooltip` too. Above
 * them, each bar's box, cut where it crosses a column's edge, takes a click
 * on that bar and adds its series' key, so a grouped or stacked bar tells
 * which one was pressed; each piece hovers its own column's point. In point
 * mode a click presses what the pointer picks there: a dot, with its series'
 * key, or else the row of the column under it. Enter presses the active
 * point.
 *
 * Around the plot, as in Astryx: a title and subtitle above it, a
 * `ChartLegend` on any side, where one beside it takes the width from the
 * plot and so moves the width mount onto the plot's own box, and a visually
 * hidden table of the data, up to 100 values. The formats are
 * `chartFormat.ts`'s, as data.
 *
 * Effect UI has no SVG `<title>` or `<desc>`, so the chart's image takes its
 * name from `aria-label` alone and its description from the visible
 * subtitle, through `aria-describedby`.
 */

import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import { ChartAxis, ChartAxisLine, ChartAxisProps } from "./ChartAxis.ts";
import { formatValueText, ValueFormat } from "./chartFormat.ts";
import { ChartGrid, ChartGridProps } from "./ChartGrid.ts";
import {
  type AnnotationBadge,
  BADGE_HEIGHT,
  badgeBounds,
  badgeX,
  ChartDomain,
  ChartMarginInput,
  ChartRow,
  ChartTarget,
  chartTargets,
  ChartValue,
  eligibleDots,
  hoverColumns,
  isDrawn,
  isPointMode,
  type Layout,
  layout,
  pickPoint,
  type PointerInput,
  rowAt,
  type Segment,
  type SeriesLayout,
  YBaseline,
} from "./chartLayout.ts";
import {
  ChartLegend,
  ChartLegendProps,
  isSideLegend,
  legendItems,
} from "./ChartLegend.ts";
import { isPrimaryMark, Mark } from "./chartMarks.ts";
import {
  ChartTooltipCard,
  ChartTooltipMarks,
  ChartTooltipProps,
  tooltipText,
} from "./ChartTooltip.ts";
import { HStack } from "./HStack.ts";
import {
  classOf,
  elementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
} from "./internal.ts";
import { LOCALE } from "./locale.ts";
import { Text } from "./Text.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";
import { VStack } from "./VStack.ts";

export const ChartProps = Schema.Struct({
  /** Rows to draw: the x field and each series' field. */
  data: Schema.Array(ChartRow),
  /**
   * The field each row's x is read from. On a category x axis, rows that
   * share an x value share one band, so their points draw at one x: give each
   * row its own x, such as a time to the second, to draw each one.
   */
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
  /**
   * The active point's values in a card, with a crosshair, and the chart
   * focusable to step through its points by keyboard. Default `false`.
   */
  tooltip: Schema.optional(Schema.Union([Schema.Boolean, ChartTooltipProps])),
  /**
   * A click on a point's column, or Enter on the active point, emits
   * `PressedPoint`. Default `false`.
   */
  isPointPressable: Schema.optional(Schema.Boolean),
  /** A key of the series, one entry each unless it names its own. Default `false`. */
  legend: Schema.optional(Schema.Union([Schema.Boolean, ChartLegendProps])),
  /** The x value's text in the tooltip and the hidden data table. */
  formatXValue: Schema.optional(ValueFormat),
  /** A heading above the chart, and the chart image's name. */
  title: Schema.optional(Schema.String),
  /** Text under the title, and the chart image's description. */
  subtitle: Schema.optional(Schema.String),
});
export type ChartProps = typeof ChartProps.Type;

export const ChartOmittedProps = {
  interactions: {
    rule: "react-runtime",
    reason:
      "React elements over the plot; `isPointPressable` and `ChartEvents` press a point.",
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

/** What the chart emits: the row of a point the user clicked. */
export const ChartEvents = UiSchema.TaggedEnum({
  /**
   * The row's index in `data`, its x value, and the `key` of the bar or the
   * point-mode dot pressed, absent for a row: a click in its column on no
   * bar, or Enter on it.
   */
  PressedPoint: {
    index: Schema.Int,
    x: ChartValue,
    series: Schema.optional(Schema.String),
  },
});

/** The point that is active, and whether a key or the pointer moved it there. */
const ChartActive = Schema.Struct({
  ...ChartTarget.fields,
  by: Schema.Literals(["pointer", "keyboard"]),
});
type ChartActive = typeof ChartActive.Type;

const StepKey = Schema.Literals(["ArrowRight", "ArrowLeft", "Home", "End"]);
type StepKey = typeof StepKey.Type;
const ChartKey = Schema.Union([StepKey, Schema.Literals(["Escape", "Enter"])]);

const ChartMessage = UiSchema.TaggedEnum({
  MeasuredWidth: { width: Schema.Number },
  /** The pointer moved onto the column or the dot's reach where `target` is active. */
  Hovered: { target: ChartTarget },
  /** The pointer left the plot, or, in point mode, every dot's reach. */
  Left: {},
  /** A key the focused chart acts on. */
  PressedKey: { key: ChartKey },
  /** Focus left the chart. */
  Blurred: {},
  /** A click on this row's column, or on its bar or dot of the `series` key. */
  ClickedPoint: {
    index: Schema.Int,
    x: ChartValue,
    series: Schema.optional(Schema.String),
  },
});

/** The `key` of the series at `series` when it is a dot, as a picked dot's is. */
const dotKey = (plot: Layout, series: number) => {
  const laidOut = plot.series[series];
  return laidOut?._tag === "dot" ? laidOut.mark.key : undefined;
};

/**
 * `active` while the chart still draws its point, and `null` once a change
 * to its data or marks took the point away.
 */
const currentActive = (plot: Layout, active: ChartActive | null) =>
  active !== null &&
  (active.mode === "point"
    ? chartTargets(plot).filter(({ mode }) => mode === "point")
    : hoverColumns(plot)
  ).some(
    ({ index, series }) => index === active.index && series === active.series,
  )
    ? active
    : null;

/**
 * The point a step key moves to among `targets`: the next or previous, the
 * first or last. With none active, ArrowRight picks the first and ArrowLeft
 * the last.
 */
const steppedTarget = (
  targets: readonly ChartTarget[],
  active: ChartActive | null,
  key: StepKey,
) => {
  const last = targets.length - 1;
  const at =
    active === null
      ? -1
      : targets.findIndex(
          (target) =>
            target.index === active.index &&
            target.series === active.series &&
            target.mode === active.mode,
        );
  const position = Match.value(key).pipe(
    Match.when("Home", () => 0),
    Match.when("End", () => last),
    Match.when("ArrowRight", () => (at < 0 ? 0 : Math.min(at + 1, last))),
    Match.when("ArrowLeft", () => (at < 0 ? last : Math.max(at - 1, 0))),
    Match.exhaustive,
  );
  return targets[position];
};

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

/** What `TrackPointer` picks from, in plot pixels. */
const PointerArgs = Schema.Struct({
  plotWidth: Schema.Number,
  plotHeight: Schema.Number,
  dots: Schema.Array(
    Schema.Struct({
      index: Schema.Int,
      series: Schema.Int,
      x: Schema.Number,
      y: Schema.Number,
      radius: Schema.Number,
    }),
  ),
  columns: Schema.Array(
    Schema.Struct({
      index: Schema.Int,
      series: Schema.Int,
      x0: Schema.Number,
      x1: Schema.Number,
    }),
  ),
});

const POINTER_EVENTS = [
  "pointermove",
  "pointerdown",
  "pointerup",
  "pointerleave",
  "click",
] as const;

/** A pointer event on the plot, its position as a fraction of the plot's box. */
interface PointerSample {
  readonly type: (typeof POINTER_EVENTS)[number];
  readonly fx: number;
  readonly fy: number;
  readonly pointerType: string;
  readonly buttons: number;
  readonly pressure: number;
}

/** What `TrackPointer` reports: a new pick under the pointer, or a click's. */
interface PointerPick {
  readonly _tag: "Hovered" | "Pressed";
  readonly target: ChartTarget | null;
}

const isSameTarget = Schema.toEquivalence(Schema.NullOr(ChartTarget));

/** Each pointer event on `node`, in the order the browser sends them. */
const pointerSamples = (node: Element) =>
  Stream.callback<PointerSample>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const listening = new AbortController();
        for (const type of POINTER_EVENTS)
          node.addEventListener(
            type,
            (event: Event) => {
              if (!(event instanceof MouseEvent)) return;
              const box = node.getBoundingClientRect();
              const isPointer = event instanceof PointerEvent;
              Queue.offerUnsafe(queue, {
                type,
                fx: (event.clientX - box.left) / box.width,
                fy: (event.clientY - box.top) / box.height,
                pointerType: isPointer ? event.pointerType : "mouse",
                buttons: event.buttons,
                pressure: isPointer ? event.pressure : 0,
              });
            },
            { signal: listening.signal },
          );
        return listening;
      }),
      (listening) =>
        Effect.sync(() => {
          listening.abort();
        }),
    ),
  );

interface PointerState {
  readonly args: typeof PointerArgs.Type;
  /**
   * The last press: a click takes its pointer type, buttons and pressure,
   * and presses only the point the press picked.
   */
  readonly down: PointerInput | undefined;
  /** Where the last press was released, which a click's whole pixels blur. */
  readonly up: PointerInput | undefined;
}

const hovered = (target: ChartTarget | null): PointerPick => ({
  _tag: "Hovered",
  target,
});

/** What one pointer event, or new args, picks on a point-mode plot. */
const stepPointer = (
  state: PointerState,
  step:
    | PointerSample
    | { readonly type: "args"; readonly args: PointerState["args"] },
): readonly [PointerState, readonly PointerPick[]] => {
  if (step.type === "args") return [{ ...state, args: step.args }, []];
  if (step.type === "pointerleave") return [state, [hovered(null)]];
  const { plotWidth, plotHeight, dots, columns } = state.args;
  const input: PointerInput = {
    x: step.fx * plotWidth,
    y: step.fy * plotHeight,
    pointerType: step.pointerType,
    buttons: step.buttons,
    pressure: step.pressure,
  };
  if (step.type === "pointerup") return [{ ...state, up: input }, []];
  if (step.type === "click") {
    const down = state.down ?? input;
    const { x, y } = state.up ?? input;
    const pick = (at: PointerInput) =>
      pickPoint(dots, columns, at) ?? rowAt(columns, at.x);
    const target = pick({ ...down, x, y });
    const consumed = { ...state, down: undefined, up: undefined };
    return isSameTarget(pick(down), target)
      ? [consumed, [{ _tag: "Pressed", target }]]
      : [consumed, []];
  }
  return [
    step.type === "pointerdown"
      ? { ...state, down: input, up: undefined }
      : state,
    [hovered(pickPoint(dots, columns, input))],
  ];
};

/**
 * Picks the point under the pointer on a point-mode plot, `node` spanning
 * it. Reports a pick only when it changes, `null` beyond every reach and
 * when the pointer leaves, and each click's pick. A click takes the pointer
 * type, buttons and pressure of the press before it, so a touch tap, whose
 * pointer leaves before its click, presses the row it showed.
 */
export const TrackPointer = Mount.makeStream(
  "Chart.TrackPointer",
  { args: PointerArgs },
  (node: Element, args, changes) =>
    Stream.merge(
      Stream.map(changes, (latest) => ({
        type: "args" as const,
        args: latest,
      })),
      pointerSamples(node),
    ).pipe(
      Stream.mapAccum(
        (): PointerState => ({ args, down: undefined, up: undefined }),
        stepPointer,
      ),
      Stream.changesWith(
        (a: PointerPick, b: PointerPick) =>
          a._tag === "Hovered" &&
          b._tag === "Hovered" &&
          isSameTarget(a.target, b.target),
      ),
    ),
);

// Copied from Astryx's charts 0.7.24-canary.ge73b067 `Chart.tsx`.
const styles = stylex.create({
  container: {
    width: "100%",
  },
  title: {
    marginBlockEnd: spacingVars["--spacing-4"],
  },
  chartArea: {
    flex: 1,
    minWidth: 0,
    overflow: "clip",
  },
  pressableColumn: {
    cursor: "pointer",
  },
});

const LINE_STROKE_WIDTH = 2;
const REFERENCE_STROKE_WIDTH = 1;
const REFERENCE_DASHARRAY = "6 3";
const REFERENCE_BAND_OPACITY = 0.1;
const ERROR_BAR_STROKE_WIDTH = 1.5;
const ERROR_BAR_CAP_WIDTH = 8;
const BAND_OPACITY = 0.15;
const LINE_DOT_RADIUS = 3;
const AREA_OPACITY = 0.3;
const AREA_STROKE_WIDTH = 2;
const DOT_OPACITY = 0.8;
const MAX_TABLE_POINTS = 100;

const lineList = new Intl.ListFormat(LOCALE, {
  style: "long",
  type: "conjunction",
});

const accessibleLabel = (props: ChartProps) => {
  const series = props.series.filter(isPrimaryMark);
  return (
    props.title ??
    (series.length === 0
      ? "Chart"
      : `Chart of ${lineList.format(series.map((mark) => mark.label ?? mark.key))} by ${props.xKey}`)
  );
};

const isShown = (text: string | undefined): text is string =>
  text !== undefined && text !== "";

/**
 * The data as a table for assistive technology: the x and a column per
 * primary series key, in the first of its series' formats, while it holds at
 * most `MAX_TABLE_POINTS` values.
 */
const dataTable = <M>(h: Html.H<M>, props: ChartProps, label: string) => {
  const formats = new Map<string, ValueFormat | undefined>();
  for (const mark of props.series.filter(isPrimaryMark))
    if (!formats.has(mark.key)) formats.set(mark.key, mark.formatValue);
  const keys = [...formats.keys()];
  const { data, xKey } = props;
  if (
    data.length === 0 ||
    keys.length === 0 ||
    data.length * keys.length > MAX_TABLE_POINTS
  )
    return undefined;
  const column = (text: string) => h.th.attr("scope", "col").children(text);
  return VisuallyHidden(h, { as: "div" }).children(
    h.table.children(
      h.caption.children(`${label} data`),
      h.thead.children(h.tr.children(column(xKey), ...keys.map(column))),
      h.tbody.children(
        ...data.map((row) =>
          h.tr.children(
            h.th
              .attr("scope", "row")
              .children(formatValueText(row[xKey], props.formatXValue)),
            ...keys.map((key) =>
              h.td.children(formatValueText(row[key], formats.get(key))),
            ),
          ),
        ),
      ),
    ),
  );
};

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

const segment = <M>(
  h: Html.H<M>,
  plot: Layout,
  { x1, y1, x2, y2 }: Segment,
  color: string,
  width: number,
) =>
  h.line.attrs({
    x1: String(x1),
    x2: String(x2),
    y1: String(y1),
    y2: String(y2),
    stroke: color,
    "stroke-width": String(width),
    "vector-effect": plot.width === null ? "non-scaling-stroke" : undefined,
  });

const plotX = (fraction: number, shift: number) =>
  `calc(${String(fraction * 100)}% ${shift < 0 ? "-" : "+"} ${String(Math.abs(shift))}px)`;

const annotationBadge = <M>(
  h: Html.H<M>,
  plot: Layout,
  badge: AnnotationBadge,
  color: string,
) => {
  const { anchor, shift, topY, width, text } = badge;
  const { start, end } = badgeBounds(width);
  const group =
    plot.width === null
      ? h.g.style({
          transform: `translate(clamp(${plotX(0, start)}, ${plotX(anchor, shift)}, ${plotX(1, -end)}), ${String(topY)}px)`,
        })
      : h.g.attr(
          "transform",
          `translate(${String(badgeX(badge, plot.plotWidth))},${String(topY)})`,
        );
  return group.attr("pointer-events", "none").children(
    h.rect.attrs({
      x: "0",
      y: "0",
      width: String(width),
      height: String(BADGE_HEIGHT),
      rx: "3",
      fill: "var(--color-background-popover)",
      "fill-opacity": "0.85",
      stroke: color,
      "stroke-width": "0.5",
    }),
    h.svgText
      .attrs({
        x: String(width / 2),
        y: String(BADGE_HEIGHT / 2),
        dy: "0.35em",
        "text-anchor": "middle",
        "font-size": "10",
        "font-weight": "500",
        fill: color,
      })
      .children(text),
  );
};

const referenceLineMark = <M>(
  h: Html.H<M>,
  plot: Layout,
  series: SeriesOf<"referenceLine">,
) => {
  const { mark, color, band, lines, badge } = series;
  const width = mark.strokeWidth ?? REFERENCE_STROKE_WIDTH;
  const dasharray = mark.strokeDasharray ?? REFERENCE_DASHARRAY;
  return h.g.children(
    band === undefined
      ? undefined
      : h.rect.attrs({
          x: String(band.x),
          y: String(band.y),
          width: String(band.width),
          height: String(band.height),
          fill: color,
          opacity: String(mark.bandOpacity ?? REFERENCE_BAND_OPACITY),
        }),
    ...lines.map((at) =>
      segment(h, plot, at, color, width).attr("stroke-dasharray", dasharray),
    ),
    badge === undefined || plot.width === null
      ? undefined
      : annotationBadge(h, plot, badge, color),
  );
};

const errorBarMark = <M>(
  h: Html.H<M>,
  plot: Layout,
  series: SeriesOf<"errorBar">,
) => {
  const { mark, color, whiskers } = series;
  const width = mark.strokeWidth ?? ERROR_BAR_STROKE_WIDTH;
  const capWidth = mark.capWidth ?? ERROR_BAR_CAP_WIDTH;
  const half = Number.isFinite(capWidth) ? Math.max(0, capWidth) / 2 : 0;
  const cap = (x: number, at: number) =>
    plot.width === null
      ? stroke(
          h,
          plot,
          `M${String(x)},${String(at - width / 2)}v${String(width)}`,
          color,
          half * 2,
        )
      : segment(
          h,
          plot,
          { x1: x - half, y1: at, x2: x + half, y2: at },
          color,
          width,
        );
  return h.g.children(
    ...whiskers
      .filter((at) => isDrawn(at) && Number.isFinite(at.y0))
      .map(({ x, y, y0 }) =>
        h.g.children(
          segment(h, plot, { x1: x, y1: y, x2: x, y2: y0 }, color, width),
          cap(x, y),
          cap(x, y0),
        ),
      ),
  );
};

const bandMark = <M>(h: Html.H<M>, series: SeriesOf<"band">) =>
  series.area === ""
    ? undefined
    : h.path.attrs({
        d: series.area,
        fill: series.color,
        "fill-opacity": String(series.mark.opacity ?? BAND_OPACITY),
        stroke: "none",
      });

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
        referenceLine: (reference) => referenceLineMark(h, plot, reference),
        errorBar: (errorBar) => errorBarMark(h, plot, errorBar),
        band: (band) => bandMark(h, band),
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
    active: Schema.NullOr(ChartActive),
    /** The keyboard's last step as the live region reads it. */
    announcement: Schema.String,
  }),
  message: ChartMessage,
  events: ChartEvents,
  restore: false,
}).make({
  init: () => ({ width: null, active: null, announcement: "" }),
  update: {
    MeasuredWidth: ($, { width }) => $.evolve({ width: () => width }),
    Hovered: ($, { target }) =>
      $.evolve({ active: () => ({ ...target, by: "pointer" as const }) }),
    Left: ($) => $.evolve({ active: () => null }),
    PressedKey: ($, { key }) => {
      const plot = layout($.props, $.model.width);
      const active = currentActive(plot, $.model.active);
      if (key === "Escape")
        return $.model.active?.by === "keyboard"
          ? $.evolve({ active: () => null })
          : $.model;
      if (key === "Enter") {
        if (active === null) return $.model;
        const { index } = active;
        const x = $.props.data[index]?.[$.props.xKey] ?? null;
        const series =
          active.mode === "point" ? dotKey(plot, active.series) : undefined;
        return $.emit(
          ChartEvents.PressedPoint(
            series === undefined ? { index, x } : { index, x, series },
          ),
        );
      }
      const target = steppedTarget(chartTargets(plot), active, key);
      return target === undefined
        ? $.model
        : $.evolve({
            active: () => ({ ...target, by: "keyboard" as const }),
            announcement: () => tooltipText(plot, $.props, target),
          });
    },
    Blurred: ($) =>
      $.model.active?.by === "keyboard"
        ? $.evolve({ active: () => null })
        : $.model,
    ClickedPoint: ($, { index, x, series }) =>
      $.emit(
        ChartEvents.PressedPoint(
          series === undefined ? { index, x } : { index, x, series },
        ),
      ),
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
    const active =
      tooltip === undefined ? null : currentActive(plot, model.active);
    const pressable = props.isPointPressable === true;
    const axisLines = axes.flatMap((axis) => {
      const axisLine = ChartAxisLine(h, plot, axis);
      return axisLine === undefined ? [] : [axisLine];
    });
    const label = accessibleLabel(props);
    const descriptionId = h.id("chart-description");
    const subtitle = isShown(props.subtitle) ? props.subtitle : undefined;
    const legend =
      props.legend === true
        ? {}
        : props.legend === false
          ? undefined
          : props.legend;
    const legendPosition = legend?.position ?? "bottom";
    const legendView =
      legend === undefined
        ? undefined
        : ChartLegend(h, {
            ...legend,
            items: legend.items ?? legendItems(plot.series),
          });
    const columnLayer = plotLayer(h, plot, "hidden");
    const xOf = (index: number) => props.data[index]?.[props.xKey] ?? null;
    const columns = hoverColumns(plot);
    const barHits = pressable
      ? plot.series.flatMap((series) =>
          series._tag === "bar"
            ? series.bars.flatMap(({ index }) => {
                const point = series.points[index];
                if (point === undefined) return [];
                const left = point.x - series.barWidth / 2;
                const right = point.x + series.barWidth / 2;
                return columns.flatMap((column) => {
                  const x0 = Math.max(left, column.x0);
                  const x1 = Math.min(right, column.x1);
                  if (x1 <= x0) return [];
                  const hit = h.rect
                    .attrs({
                      x: String(x0),
                      y: String(Math.min(point.y, point.y0)),
                      width: String(x1 - x0),
                      height: String(Math.abs(point.y0 - point.y)),
                      fill: "transparent",
                    })
                    .class(classOf(styles.pressableColumn))
                    .on(
                      "click",
                      ChartMessage.ClickedPoint({
                        index,
                        x: xOf(index),
                        series: series.mark.key,
                      }),
                    );
                  return tooltip === undefined
                    ? [hit]
                    : [
                        hit.on(
                          "pointerenter",
                          ChartMessage.Hovered({
                            target: {
                              index: column.index,
                              series: column.series,
                              mode: "row",
                            },
                          }),
                        ),
                      ];
                });
              })
            : [],
        )
      : [];
    const rowColumns = () =>
      (tooltip === undefined
        ? columnLayer
        : columnLayer.on("pointerleave", ChartMessage.Left())
      ).children(
        ...columns.map(({ index, series, x0, x1 }) => {
          const column = h.rect.attrs({
            x: String(x0),
            y: "0",
            width: String(x1 - x0),
            height: String(plot.plotHeight),
            fill: "transparent",
          });
          const hoverable =
            tooltip === undefined
              ? column
              : column.on(
                  "pointerenter",
                  ChartMessage.Hovered({
                    target: { index, series, mode: "row" },
                  }),
                );
          return pressable
            ? hoverable
                .class(classOf(styles.pressableColumn))
                .on(
                  "click",
                  ChartMessage.ClickedPoint({ index, x: xOf(index) }),
                )
            : hoverable;
        }),
        barHits.length === 0 ? undefined : h.g.children(...barHits),
      );
    const capture = h.rect.attrs({
      x: "0",
      y: "0",
      width: String(plot.plotWidth),
      height: String(plot.plotHeight),
      fill: "transparent",
    });
    const pointerCapture = () =>
      columnLayer.children(
        (pressable
          ? capture.class(classOf(styles.pressableColumn))
          : capture
        ).onMount(
          TrackPointer({
            plotWidth: plot.plotWidth,
            plotHeight: plot.plotHeight,
            dots: eligibleDots(plot),
            columns,
          }).pipe(
            Mount.map(({ _tag, target }) => {
              if (_tag === "Hovered") {
                if (tooltip === undefined) return Component.noop;
                return target === null
                  ? ChartMessage.Left()
                  : ChartMessage.Hovered({ target });
              }
              if (!pressable || target === null) return Component.noop;
              const { index, series, mode } = target;
              return ChartMessage.ClickedPoint({
                index,
                x: xOf(index),
                series: mode === "point" ? dotKey(plot, series) : undefined,
              });
            }),
          ),
        ),
      );
    const pointColumns =
      tooltip === undefined && !pressable
        ? undefined
        : isPointMode(plot)
          ? pointerCapture()
          : rowColumns();
    const onKey = ({ key, alt, ctrl, meta }: Html.KeyPayload) => {
      if (alt || ctrl || meta || !Schema.is(ChartKey)(key)) return undefined;
      if (key === "Escape" && model.active?.by !== "keyboard") return undefined;
      if (key === "Enter" && (!pressable || active === null)) return undefined;
      return ChartMessage.PressedKey({ key });
    };
    const measure = MeasureChartWidth().pipe(
      Mount.map((width) => ChartMessage.MeasuredWidth({ width })),
    );
    const image = h.svg
      .attrs({
        role: "img",
        height: String(plot.height),
        "aria-label": label,
        "aria-describedby": subtitle === undefined ? undefined : descriptionId,
      })
      .style({
        width: `calc(100% - ${String(plot.margin.left + plot.margin.right)}px)`,
        marginLeft: `${String(plot.margin.left)}px`,
        overflow: "visible",
      });
    const svg = (
      tooltip === undefined || chartTargets(plot).length === 0
        ? image
        : image
            .attr("tabindex", "0")
            .class(classOf(focusOutlineStyles.focusVisible))
            .on("keydown", onKey, { preventDefault: true })
            .on("blur", ChartMessage.Blurred())
    ).children(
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
          ...(plot.width === null
            ? plot.series.map((series) =>
                series._tag === "referenceLine" && series.badge !== undefined
                  ? annotationBadge(h, plot, series.badge, series.color)
                  : undefined,
              )
            : []),
          axisLines.length === 0
            ? undefined
            : plotLayer(h, plot, "visible").children(...axisLines),
          ...axes.map((axis) => ChartAxis(h, plot, axis)),
          pointColumns,
          tooltip === undefined || active === null
            ? undefined
            : plotLayer(h, plot, "visible").children(
                ...ChartTooltipMarks(h, plot, props, active, tooltip),
              ),
        ),
    );
    const sideLegend = legend !== undefined && isSideLegend(legend.position);
    const container = withStyleX(elementOf(h, "div"), styles.container);
    return (sideLegend ? container : container.onMount(measure)).children(
      isShown(props.title) || subtitle !== undefined
        ? withStyleX(elementOf(h, "div"), styles.title).children(
            isShown(props.title)
              ? Text(h, {
                  type: "body",
                  weight: "semibold",
                  display: "block",
                }).children(props.title)
              : undefined,
            subtitle === undefined
              ? undefined
              : Text(h, { type: "supporting", display: "block" })
                  .id(descriptionId)
                  .children(subtitle),
          )
        : undefined,
      legend === undefined
        ? svg
        : sideLegend
          ? HStack(h, { gap: 4 }).children(
              legendPosition === "start" ? legendView : undefined,
              withStyleX(elementOf(h, "div"), styles.chartArea)
                .onMount(measure)
                .children(svg),
              legendPosition === "end" ? legendView : undefined,
            )
          : VStack(h, { gap: 4 }).children(
              legendPosition === "top" ? legendView : undefined,
              svg,
              legendPosition === "bottom" ? legendView : undefined,
            ),
      tooltip === undefined
        ? undefined
        : VisuallyHidden(h, { as: "div" })
            .attr("aria-live", "polite")
            .children(
              active?.by === "keyboard" ? model.announcement : undefined,
            ),
      tooltip === undefined || active === null
        ? undefined
        : ChartTooltipCard(h, plot, props, active, tooltip),
      dataTable(h, props, label),
    );
  },
});
