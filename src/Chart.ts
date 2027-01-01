// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Chart`: marks against one x and one y scale, with the look of
 * `@astryxdesign/charts` 0.7.35-canary.gdc97b22 `Chart.tsx`. The props are data
 * where Astryx takes elements.
 *
 * Effect UI has no SVG `<title>` or `<desc>`, so the image takes its name from
 * `aria-label` and its description from the visible subtitle.
 */

import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Struct from "effect/Struct";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlMount from "effect/ui/html/HtmlMount";
import * as ListNavigation from "effect/ui/kit/ListNavigation";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import {
  axisTicks,
  ChartAxis,
  ChartAxisLine,
  ChartAxisProps,
  ChartLabelProbe,
} from "./ChartAxis.ts";
import { chartAxisTitles } from "./chartAxisTitle.ts";
import { formatValueText, ValueFormat } from "./chartFormat.ts";
import { ChartGL } from "./ChartGL.ts";
import { HeatmapCell, streamVertices } from "./chartGLGeometry.ts";
import { chartGLSummary } from "./chartGLSummary.ts";
import { ChartGrid, ChartGridProps } from "./ChartGrid.ts";
import {
  type AnnotationBadge,
  BADGE_HEIGHT,
  badgeBounds,
  badgeX,
  chartCells,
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
  UNMEASURED_TEXT,
  YBaseline,
} from "./chartLayout.ts";
import {
  ChartLegend,
  ChartLegendProps,
  isSideLegend,
  legendItems,
} from "./ChartLegend.ts";
import {
  CartesianMark,
  HeatmapChartMark,
  isPrimaryMark,
  primaryDataKeys,
} from "./chartMarks.ts";
import {
  ChartTooltipCard,
  ChartTooltipMarks,
  ChartTooltipProps,
  type ChartTooltipRender,
  keyboardTargets,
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
import { calendarOf, LOCALE } from "./locale.ts";
import { scoped, scopeReads } from "./scope.ts";
import { Text } from "./Text.ts";
import { cutTextDirection } from "./textDirection.ts";
import { TruncateTooltip } from "./truncateTooltip.ts";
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
  series: Schema.Union([
    Schema.Array(CartesianMark),
    Schema.Array(HeatmapChartMark),
  ]),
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
   * focusable to step through its points by keyboard. Defaults to true for
   * a chart with `dotGLInteractive` and false otherwise.
   */
  tooltip: Schema.optional(Schema.Union([Schema.Boolean, ChartTooltipProps])),
  /**
   * The row to show as active while the user points at none in this chart,
   * such as the one another chart's `ChangedActive` reports. Needs `tooltip`.
   */
  activeIndex: Schema.optional(Schema.NullOr(Schema.Int)),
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
  bottomAxisTitle: Schema.optional(Schema.String),
  leftAxisTitle: Schema.optional(Schema.String),
  xstyle: Schema.optional(
    Schema.declare<stylex.StyleXStyles>(
      (value): value is stylex.StyleXStyles =>
        value === false || typeof value === "object",
    ),
  ),
});
export type ChartProps = typeof ChartProps.Type;

export const ChartOmittedProps = {
  interactions: {
    rule: "react-runtime",
    reason:
      "React elements over the plot; `isPointPressable` and `ChartEvents` press a point.",
  },
  children: {
    rule: "react-runtime",
    reason: "React SVG content; props here are data.",
  },
  className: sharedOmissions.className,
  style: sharedOmissions.style,
  ref: sharedOmissions.ref,
} as const satisfies OmittedProps;

/** What the chart emits: the point the user clicked, and the row they point at. */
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
  /** The row the pointer or the arrow keys reached, `null` once they left. */
  ChangedActive: { index: Schema.NullOr(Schema.Int) },
});

/** The point that is active, and whether a key or the pointer moved it there. */
const ChartActive = Schema.Struct({
  ...ChartTarget.fields,
  by: Schema.Literals(["pointer", "keyboard"]),
});
type ChartActive = typeof ChartActive.Type;

const ChartKey = Schema.Literals([
  "ArrowRight",
  "ArrowLeft",
  "Home",
  "End",
  "Escape",
  "Enter",
]);

const ChartMessage = UiSchema.TaggedEnum({
  MeasuredWidth: { width: Schema.Number },
  MeasuredLabelType: { fontSize: Schema.Number, lineHeight: Schema.Number },
  MeasuredLeftAxis: { width: Schema.Number },
  /** The pointer moved onto the column or the dot's reach where `target` is active. */
  Hovered: { target: ChartTarget },
  /** The pointer left the plot, or, in point mode, every dot's reach. */
  Left: {},
  ChangedGLAvailability: { series: Schema.Int, available: Schema.Boolean },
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

const Measured = {
  width: Schema.NullOr(Schema.Number),
  metrics: Schema.Struct({
    fontSize: Schema.Number,
    lineHeight: Schema.Number,
  }),
  leftAxisWidth: Schema.NullOr(Schema.Number),
};

const isShown = (text: string | undefined): text is string =>
  text !== undefined && text !== "";

const layoutOf = (
  props: ChartProps,
  measured: Schema.Struct.Type<typeof Measured>,
  calendar: string,
) => {
  const { legend } = props;
  const isLegendAtStart =
    typeof legend === "object" && legend.position === "start";
  return layout(
    {
      ...props,
      calendar,
      alignsLabelsWithHeading: isShown(props.title) && !isLegendAtStart,
    },
    measured.width,
    measured,
  );
};

type ChartMeasurement = Schema.Struct.Type<typeof Measured>;

const geometryOf = (
  props: ChartProps,
  measurement: ChartMeasurement,
  calendar: string,
) => {
  const plot = layoutOf(props, measurement, calendar);
  const dots = eligibleDots(plot);
  const columns = hoverColumns(plot);
  const cells = chartCells(plot);
  const targets = chartTargets(plot, dots, columns, cells);
  const size =
    plot.x._tag === "band" && plot.yBand !== undefined
      ? { width: plot.x.step, height: plot.yBand.step }
      : undefined;
  return {
    plot,
    dots,
    columns,
    cellHits:
      size === undefined
        ? undefined
        : cells.map((cell) => ({
            ...cell,
            x: cell.x - (size.width - cell.width) / 2,
            y: cell.y - (size.height - cell.height) / 2,
            ...size,
          })),
    targets,
    keyboard: keyboardTargets(
      plot,
      targets,
      typeof props.tooltip === "object" ? props.tooltip.series : undefined,
    ),
  };
};

const geometryFields = [
  "xKey",
  "height",
  "margin",
  "yBaseline",
  "yDomain",
  "xDomain",
  "axes",
  "bottomAxisTitle",
  "leftAxisTitle",
  "series",
  "data",
] as const;

const GeometryInputs = Schema.Struct({
  ...Struct.pick(ChartProps.fields, geometryFields),
  ...Measured,
  calendar: Schema.String,
  tooltipSeries: ChartTooltipProps.fields.series,
  hasTitle: Schema.Boolean,
  hasStartLegend: Schema.Boolean,
});
const sameGeometryInputs = Schema.toEquivalence(GeometryInputs);
const geometryCache = new WeakMap<
  object,
  {
    readonly inputs: typeof GeometryInputs.Type;
    readonly geometry: ReturnType<typeof geometryOf>;
  }
>();

export const chartGeometry = (
  cacheKey: object,
  props: ChartProps,
  measurement: ChartMeasurement,
  calendar = "gregory",
) => {
  const inputs = {
    calendar,
    ...Struct.pick(props, geometryFields),
    tooltipSeries:
      typeof props.tooltip === "object" ? props.tooltip.series : undefined,
    width: measurement.width,
    metrics: measurement.metrics,
    leftAxisWidth: measurement.leftAxisWidth,
    hasTitle: isShown(props.title),
    hasStartLegend:
      typeof props.legend === "object" && props.legend.position === "start",
  };
  const known = geometryCache.get(cacheKey);
  if (
    known !== undefined &&
    (known.inputs.axes === inputs.axes ||
      inputs.axes?.every(
        (axis, index) => axis === known.inputs.axes?.[index],
      )) &&
    sameGeometryInputs(known.inputs, inputs)
  ) {
    if (
      known.inputs.data !== inputs.data ||
      known.inputs.series !== inputs.series
    ) {
      geometryCache.set(cacheKey, { inputs, geometry: known.geometry });
    }
    return known.geometry;
  }
  const geometry = geometryOf(props, measurement, calendar);
  geometryCache.set(cacheKey, { inputs, geometry });
  return geometry;
};

/** The `key` of the series at `series` when it is a dot, as a picked dot's is. */
const dotKey = (plot: Layout, series: number) => {
  const laidOut = plot.series[series];
  return laidOut?._tag === "dot" ? laidOut.mark.key : undefined;
};

/**
 * `active` while the chart still draws its point, and `null` once a change
 * to its data or marks took the point away.
 */
const currentActive = (
  { targets, columns }: ReturnType<typeof geometryOf>,
  active: ChartActive | null,
) => {
  if (active === null) return null;
  const exists =
    active.mode === "row"
      ? columns.some(
          ({ index, series }) =>
            index === active.index && series === active.series,
        )
      : targets.some((target) => isSameTarget(target, active));
  return exists ? active : null;
};

const sharedActive = (
  { columns, targets, plot }: ReturnType<typeof geometryOf>,
  index: number | null | undefined,
): ChartTarget | null => {
  if (index === null || index === undefined) return null;
  if (plot.yBand !== undefined)
    return targets.find((target) => target.index === index) ?? null;
  const column = columns.find((one) => one.index === index);
  return column === undefined
    ? null
    : { index: column.index, series: column.series, mode: "row" };
};

const activeChange = (
  before: ChartActive | null,
  after: ChartTarget | null,
) => {
  const index = after?.index ?? null;
  return index === (before?.index ?? null)
    ? []
    : [ChartEvents.ChangedActive({ index })];
};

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
  cells: Schema.optional(
    Schema.Array(
      HeatmapCell.mapFields((fields) => ({ ...fields, series: Schema.Int })),
    ),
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
  const { plotWidth, plotHeight, dots, columns, cells } = state.args;
  const input: PointerInput = {
    x: step.fx * plotWidth,
    y: step.fy * plotHeight,
    pointerType: step.pointerType,
    buttons: step.buttons,
    pressure: step.pressure,
  };
  const pick = (at: PointerInput): ChartTarget | null => {
    if (cells === undefined) return pickPoint(dots, columns, at);
    const cell = cells.findLast(
      ({ x, y, width, height }) =>
        at.x >= x && at.x < x + width && at.y >= y && at.y < y + height,
    );
    return cell === undefined
      ? null
      : { index: cell.index, series: cell.series, mode: "cell" };
  };
  if (step.type === "pointerup") return [{ ...state, up: input }, []];
  if (step.type === "click") {
    const down = state.down ?? input;
    const { x, y } = state.up ?? input;
    const press = (at: PointerInput) =>
      pick(at) ?? (cells === undefined ? rowAt(columns, at.x) : null);
    const target = press({ ...down, x, y });
    const consumed = { ...state, down: undefined, up: undefined };
    return isSameTarget(press(down), target)
      ? [consumed, [{ _tag: "Pressed", target }]]
      : [consumed, []];
  }
  return [
    step.type === "pointerdown"
      ? { ...state, down: input, up: undefined }
      : state,
    [hovered(pick(input))],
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

// Copied from Astryx's charts 0.7.35-canary.gdc97b22 `Chart.tsx`.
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
  const heatmap = series.find((mark) => mark._tag === "heatmapGL");
  const dimensions =
    heatmap === undefined ? props.xKey : `${props.xKey} and ${heatmap.yKey}`;
  return (
    props.title ??
    (series.length === 0
      ? "Chart"
      : `Chart of ${lineList.format(series.map((mark) => mark.label ?? mark.key))} by ${dimensions}`)
  );
};

/**
 * The data as a table for assistive technology: the x, a heatmap's
 * `yKey`, and a column per primary series key in the first of its series'
 * formats, while it holds at most `MAX_TABLE_POINTS` values.
 */
const dataTable = <M>(h: Html.H<M>, props: ChartProps, label: string) => {
  const calendar = calendarOf(h);
  const formats = new Map<string, ValueFormat | undefined>();
  for (const mark of props.series.filter(isPrimaryMark))
    for (const key of primaryDataKeys(mark))
      if (!formats.has(key)) formats.set(key, mark.formatValue);
  const heatmaps = props.series.filter((mark) => mark._tag === "heatmapGL");
  const data = props.data;
  const xKey = props.xKey;
  for (const { yKey } of heatmaps)
    if (yKey !== xKey && !formats.has(yKey)) formats.set(yKey, undefined);
  const keys = [...formats.keys()].filter(
    (key) => heatmaps.length === 0 || key !== xKey,
  );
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
              .children(
                formatValueText(row[xKey], props.formatXValue, calendar),
              ),
            ...keys.map((key) =>
              h.td.children(
                formatValueText(row[key], formats.get(key), calendar),
              ),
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
    width: plot.width === null ? "100%" : String(plot.plotWidth),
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

const pointColor = (series: SeriesOf<"bar" | "dot">, index: number) => {
  const { color } = series.mark;
  if (typeof color === "string") return series.color;
  const paint = color?.[index];
  return paint === undefined || paint.trim() === "" ? series.color : paint;
};

const barMark = <M>(h: Html.H<M>, series: SeriesOf<"bar">) =>
  h.g
    .attr("opacity", String(unitOr(series.mark.opacity, 1)))
    .children(
      ...series.bars.map(({ d, index }) =>
        h.path.attrs({ d, fill: pointColor(series, index) }),
      ),
    );

const dotMark = <M>(h: Html.H<M>, plot: Layout, series: SeriesOf<"dot">) => {
  const opacity = String(unitOr(series.mark.opacity, DOT_OPACITY));
  return h.g.children(
    ...series.points.flatMap((at, index) =>
      isDrawn(at)
        ? [
            point(h, plot, at, series.radius, pointColor(series, index)).attr(
              "opacity",
              opacity,
            ),
          ]
        : [],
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

const candlestickMark = <M>(
  h: Html.H<M>,
  plot: Layout,
  series: SeriesOf<"candlestick">,
) =>
  h.g.children(
    ...series.candles.map(({ x, highY, lowY, bodyY, bodyHeight, color }) =>
      h.g.children(
        segment(h, plot, { x1: x, y1: highY, x2: x, y2: lowY }, color, 1),
        h.rect.attrs({
          x: String(x - series.bodyWidth / 2),
          y: String(bodyY),
          width: String(series.bodyWidth),
          height: String(bodyHeight),
          fill: color,
        }),
      ),
    ),
  );

const trendLineMark = <M>(
  h: Html.H<M>,
  plot: Layout,
  series: SeriesOf<"trendLine">,
) =>
  h.g.children(
    stroke(h, plot, series.path, series.color, series.strokeWidth).attr(
      "stroke-dasharray",
      series.mark.strokeDasharray ?? "6 3",
    ),
    series.badge === undefined
      ? undefined
      : annotationBadge(h, plot, series.badge, series.color),
  );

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

const glMark = (
  h: Html.H<typeof ChartMessage.Type>,
  plot: Layout,
  series: SeriesOf<"dot" | "heatmapGL" | "streamGL">,
  index: number,
) => {
  if (plot.width === null || plot.plotWidth <= 0 || plot.plotHeight <= 0)
    return undefined;
  const { color } = series;
  const dimensions = { width: plot.plotWidth, height: plot.plotHeight };
  const onAvailability = (available: boolean) =>
    ChartMessage.ChangedGLAvailability({ series: index, available });
  if (series._tag === "heatmapGL")
    return ChartGL(
      h,
      {
        ...dimensions,
        geometry: { _tag: "cells", cells: series.cells },
        colors:
          series.mark.colorRange.length > 0 ? series.mark.colorRange : [color],
        opacity: 1,
      },
      onAvailability,
    );
  if (series._tag === "streamGL") {
    const { lineWidth } = series.mark;
    return ChartGL(
      h,
      {
        ...dimensions,
        geometry: {
          _tag: "stream",
          vertices: streamVertices(
            series.points,
            series.samples,
            Number.isFinite(lineWidth) ? (lineWidth ?? 2) : 2,
          ),
        },
        colors: [color],
        opacity: unitOr(series.mark.opacity, 1),
      },
      onAvailability,
    );
  }
  return ChartGL(
    h,
    {
      ...dimensions,
      geometry: {
        _tag: "dots",
        points: series.points.filter(isDrawn),
        diameter: series.radius * 2,
      },
      colors: [color],
      opacity: unitOr(series.mark.opacity, DOT_OPACITY),
    },
    onAvailability,
  );
};

const seriesMark =
  (h: Html.H<typeof ChartMessage.Type>, plot: Layout) =>
  (series: SeriesLayout, index: number) =>
    h.g.children(
      Match.valueTags(series, {
        line: (line) => lineMark(h, plot, line),
        area: (area) => areaMark(h, plot, area, index),
        bar: (bar) => barMark(h, bar),
        dot: (dot) =>
          dot.mark._tag === "dot"
            ? dotMark(h, plot, dot)
            : glMark(h, plot, dot, index),
        heatmapGL: (cells) => glMark(h, plot, cells, index),
        streamGL: (stream) => glMark(h, plot, stream, index),
        candlestick: (candle) => candlestickMark(h, plot, candle),
        trendLine: (trend) => trendLineMark(h, plot, trend),
        referenceLine: (reference) => referenceLineMark(h, plot, reference),
        errorBar: (errorBar) => errorBarMark(h, plot, errorBar),
        band: (band) => bandMark(h, band),
      }),
    );

const fallbackSummary = (
  h: Html.H<typeof ChartMessage.Type>,
  data: ChartProps["data"],
  series: Extract<
    SeriesLayout,
    { readonly _tag: "dot" | "streamGL" | "heatmapGL" }
  >,
  xKey: string,
  categorical: boolean,
) =>
  h.p.children(
    chartGLSummary(
      series._tag === "streamGL"
        ? series.samples.flatMap((index) => {
            const row = data[index];
            return row === undefined ? [] : [row];
          })
        : data,
      series.mark,
      xKey,
      categorical,
    ),
  );

const markLayer = (h: Html.H<typeof ChartMessage.Type>, plot: Layout) =>
  plotLayer(h, plot, "hidden").children(
    ...plot.series.map(seriesMark(h, plot)),
  );

export interface ChartViews {
  readonly renderTooltip?: ChartTooltipRender;
  /** SVG in plot coordinates, above the marks. The chart owns pointer input. */
  readonly renderOverlay?: <M>(
    h: Html.H<M>,
    context: {
      readonly plot: Layout;
      readonly props: ChartProps;
      readonly active: ChartTarget | null;
    },
  ) => View.Input<M>;
}

/** Define once at module scope. Enable the card with the usual tooltip prop. */
export function makeChart(
  name: string,
  views: ChartTooltipRender | ChartViews = {},
) {
  const { renderTooltip, renderOverlay } =
    typeof views === "function" ? { renderTooltip: views } : views;
  return Html.component({
    name,
    props: ChartProps,
    model: Schema.Struct({
      ...Measured,
      geometryKey: Schema.Struct({}),
      active: Schema.NullOr(ChartActive),
      /** The keyboard's last step as the live region reads it. */
      announcement: Schema.String,
      failedGL: Schema.Array(Schema.Int),
    }),
    message: ChartMessage,
    events: ChartEvents,
    reads: scopeReads,
    restore: false,
  }).make({
    init: () => ({
      width: null,
      ...UNMEASURED_TEXT,
      geometryKey: {},
      active: null,
      announcement: "",
      failedGL: [],
    }),
    update: {
      MeasuredWidth: ($, { width }) => $.evolve({ width: () => width }),
      // A chart that isn't displayed, as in a closed tab, reports 0.
      MeasuredLabelType: ($, metrics) =>
        metrics.fontSize > 0 ? $.evolve({ metrics: () => metrics }) : $.model,
      MeasuredLeftAxis: ($, { width }) =>
        $.evolve({ leftAxisWidth: () => width }),
      ChangedGLAvailability: ($, { series, available }) =>
        $.evolve({
          failedGL: (failed) =>
            available
              ? failed.filter((index) => index !== series)
              : failed.includes(series)
                ? failed
                : [...failed, series],
        }),
      Hovered: ($, { target }) =>
        $.evolve({
          active: () => ({ ...target, by: "pointer" as const }),
        }).emit(...activeChange($.model.active, target)),
      Left: ($) =>
        $.evolve({ active: () => null }).emit(
          ...activeChange($.model.active, null),
        ),
      PressedKey: ($, { key }) => {
        const geometry = chartGeometry(
          $.model.geometryKey,
          $.props,
          $.model,
          $.reads.scope?.calendar,
        );
        const { plot, keyboard: targets } = geometry;
        const active = currentActive(geometry, $.model.active);
        if (key === "Escape")
          return $.model.active?.by === "keyboard"
            ? $.evolve({ active: () => null }).emit(
                ...activeChange($.model.active, null),
              )
            : $.model;
        if (key === "Enter") {
          if (active === null) return $.model;
          const { index } = active;
          const x = $.props.data[index]?.[$.props.xKey] ?? null;
          const series =
            active.mode === "point" ? dotKey(plot, active.series) : undefined;
          return $.emit(ChartEvents.PressedPoint({ index, x, series }));
        }
        const position = ListNavigation.target(key, {
          at: targets.findIndex((target) => isSameTarget(target, active)),
          last: targets.length - 1,
          orientation: "horizontal",
          loop: "none",
        });
        const target = position === undefined ? undefined : targets[position];
        return target === undefined
          ? $.model
          : $.evolve({
              active: () => ({ ...target, by: "keyboard" as const }),
              announcement: () => tooltipText(plot, $.props, target),
            }).emit(...activeChange($.model.active, target));
      },
      Blurred: ($) =>
        $.model.active?.by === "keyboard"
          ? $.evolve({ active: () => null }).emit(
              ...activeChange($.model.active, null),
            )
          : $.model,
      ClickedPoint: ($, { index, x, series }) =>
        $.emit(ChartEvents.PressedPoint({ index, x, series })),
    },
    view: (own, model) => {
      const h = scoped(own);
      const { props } = h;
      const geometry = chartGeometry(
        model.geometryKey,
        props,
        model,
        calendarOf(h),
      );
      const { plot, dots, columns, cellHits, keyboard: targets } = geometry;
      const axes = props.axes ?? [];
      const wantsTooltip =
        props.tooltip ??
        props.series.some((mark) => mark._tag === "dotGLInteractive");
      const tooltip =
        wantsTooltip === true
          ? {}
          : wantsTooltip === false
            ? undefined
            : wantsTooltip;
      const ownActive =
        tooltip === undefined ? null : currentActive(geometry, model.active);
      const active =
        tooltip === undefined
          ? null
          : (ownActive ?? sharedActive(geometry, props.activeIndex));
      const pressable = props.isPointPressable === true;
      const labelledAxes = axes.map((axis, index) => ({
        axis,
        ticks: axisTicks(plot, axis).map((tick) =>
          tick.tooltip === undefined
            ? tick
            : {
                ...tick,
                anchor: h.id("chart-tick", `${String(index)}:${tick.key}`),
              },
        ),
      }));
      const axisLines = axes.flatMap((axis) => {
        const axisLine = ChartAxisLine(h, plot, axis);
        return axisLine === undefined ? [] : [axisLine];
      });
      const label = accessibleLabel(props);
      const descriptionId = h.id("chart-description");
      const titleDescriptions = [
        { title: props.bottomAxisTitle, edge: "Bottom" },
        { title: props.leftAxisTitle, edge: "Left" },
      ].flatMap(({ title, edge }) =>
        title?.trim()
          ? [
              {
                id: h.id("chart-axis-title", edge),
                text: `${edge} axis: ${title}`,
              },
            ]
          : [],
      );
      const subtitle = isShown(props.subtitle) ? props.subtitle : undefined;
      const legend =
        props.legend === true
          ? {}
          : props.legend === false
            ? undefined
            : props.legend;
      const legendPosition = legend?.position ?? "bottom";
      const labelTooltips = labelledAxes.flatMap(({ ticks }) =>
        ticks.flatMap(({ anchor, tooltip }) => {
          if (anchor === undefined) return [];
          return [
            TruncateTooltip(h, {
              key: `${legend === undefined ? "none" : legendPosition}:${anchor}`,
              props: { side: "top", anchor, text: tooltip },
            }),
          ];
        }),
      );
      const legendView =
        legend === undefined
          ? undefined
          : ChartLegend(h, {
              ...legend,
              items: legend.items ?? legendItems(plot.series),
            });
      const columnLayer = plotLayer(h, plot, "hidden");
      const xOf = (index: number) => props.data[index]?.[props.xKey] ?? null;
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
              dots,
              cells: cellHits,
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
          : isPointMode(plot) || plot.yBand !== undefined
            ? pointerCapture()
            : rowColumns();
      const onKey = ({ key, alt, ctrl, meta }: Html.KeyPayload) => {
        if (alt || ctrl || meta || !Schema.is(ChartKey)(key)) return undefined;
        if (key === "Escape" && model.active?.by !== "keyboard")
          return undefined;
        if (key === "Enter" && (!pressable || ownActive === null))
          return undefined;
        return ChartMessage.PressedKey({ key });
      };
      const measure = HtmlMount.Size().pipe(
        Mount.map(({ width }) => ChartMessage.MeasuredWidth({ width })),
      );
      const measureLabelType = HtmlMount.Size().pipe(
        Mount.map(({ width, height }) =>
          ChartMessage.MeasuredLabelType({
            fontSize: width,
            lineHeight: height,
          }),
        ),
      );
      const measureLeftAxis = HtmlMount.Size().pipe(
        Mount.map(({ width }) => ChartMessage.MeasuredLeftAxis({ width })),
      );
      // Chrome paints an `<svg>` from a whole pixel, so the fraction of an
      // inset measured from text goes on the plot inside it.
      const start = Math.floor(plot.margin.left);
      const image = h.svg
        .attrs({
          role: "img",
          height: String(plot.height),
          "aria-label": label,
          "aria-describedby":
            [
              ...(subtitle === undefined ? [] : [descriptionId]),
              ...titleDescriptions.map(({ id }) => id),
            ].join(" ") || undefined,
        })
        .style({
          width: `calc(100% - ${String(start + plot.margin.right)}px)`,
          marginLeft: `${String(start)}px`,
          overflow: "visible",
        });
      const svg = (
        tooltip === undefined || targets.length === 0
          ? image
          : image
              .attr("tabindex", "0")
              .class(classOf(focusOutlineStyles.focusVisible))
              .on("keydown", onKey, { preventDefault: true })
              .on("blur", ChartMessage.Blurred())
      ).children(
        h.g
          .attr(
            "transform",
            `translate(${String(plot.margin.left - start)},${String(plot.margin.top)})`,
          )
          .children(
            props.grid === undefined
              ? undefined
              : plotLayer(h, plot, "visible").children(
                  ...ChartGrid(h, plot, props.grid),
                ),
            h.lazy(markLayer, plot),
            renderOverlay === undefined || plot.width === null
              ? undefined
              : h.g
                  .attrs({ "pointer-events": "none", "aria-hidden": "true" })
                  .children(renderOverlay(h, { plot, props, active })),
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
            plot.x._tag === "band" && axes.length > 0
              ? ChartLabelProbe(h).onMount(measureLabelType)
              : undefined,
            ...labelledAxes.map(({ axis, ticks }) =>
              axis === plot.alignedAxis
                ? ChartAxis(h, plot, axis, ticks).onMount(measureLeftAxis)
                : ChartAxis(h, plot, axis, ticks),
            ),
            ...chartAxisTitles(h, plot, {
              bottom: props.bottomAxisTitle,
              left: props.leftAxisTitle,
            }),
            pointColumns,
            tooltip === undefined || active === null
              ? undefined
              : plotLayer(h, plot, "visible").children(
                  ...ChartTooltipMarks(h, plot, props, active, tooltip),
                ),
          ),
      );
      const sideLegend = legend !== undefined && isSideLegend(legend.position);
      const container = withStyleX(elementOf(h, "div"), [
        styles.container,
        props.xstyle,
      ]);
      return (sideLegend ? container : container.onMount(measure)).children(
        isShown(props.title) || subtitle !== undefined
          ? withStyleX(elementOf(h, "div"), styles.title).children(
              isShown(props.title)
                ? Text(h, {
                    type: "body",
                    weight: "semibold",
                    display: "block",
                  }).children(
                    h.span
                      .attr("dir", cutTextDirection(props.title))
                      .children(props.title),
                  )
                : undefined,
              subtitle === undefined
                ? undefined
                : Text(h, { type: "supporting", display: "block" })
                    .id(descriptionId)
                    .children(
                      h.span
                        .attr("dir", cutTextDirection(subtitle))
                        .children(subtitle),
                    ),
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
        ...labelTooltips,
        tooltip === undefined
          ? undefined
          : VisuallyHidden(h, { as: "div" })
              .attr("aria-live", "polite")
              .children(
                ownActive?.by === "keyboard" ? model.announcement : undefined,
              ),
        tooltip === undefined || active === null
          ? undefined
          : ChartTooltipCard(h, plot, props, active, tooltip, renderTooltip),
        ...(plot.plotWidth <= 0 || plot.plotHeight <= 0
          ? []
          : plot.series.flatMap((series, index) => {
              if (!model.failedGL.includes(index)) return [];
              return series._tag === "streamGL" ||
                series._tag === "heatmapGL" ||
                (series._tag === "dot" && series.mark._tag !== "dot")
                ? [
                    h.lazy(
                      fallbackSummary,
                      props.data,
                      series,
                      props.xKey,
                      plot.x._tag === "band",
                    ),
                  ]
                : [];
            })),
        ...titleDescriptions.map(({ id, text }) =>
          VisuallyHidden(h, { as: "div" }).attr("id", id).children(text),
        ),
        dataTable(h, props, label),
      );
    },
  });
}

/**
 * A chart of `data` with Astryx's look: one series per mark, against one x
 * scale (a band for categories, linear for numbers) and one y scale.
 */
export const Chart = makeChart("AstryxChart");
