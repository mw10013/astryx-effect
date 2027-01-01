// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChartTooltip`: what `Chart` draws at its active point, a card the
 * kit's `Positioning` places, with the look of `@astryxdesign/charts`
 * 0.7.35-canary.gdc97b22 `ChartTooltip.tsx` and `tooltip.ts`.
 *
 * Use `makeChart` in Chart.ts for a custom tooltip body.
 */

import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import {
  colorVars,
  radiusVars,
  shadowVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Equal from "effect/Equal";
import * as Schema from "effect/Schema";
import * as Component from "effect/ui/Component";
import type * as Html from "effect/ui/html/Html";
import * as Positioning from "effect/ui/kit/Positioning";
import * as Mount from "effect/ui/Mount";
import type * as View from "effect/ui/View";

import { formatValueText, type ValueFormat } from "./chartFormat.ts";
import {
  type ChartRow,
  type ChartTarget,
  type ChartValue,
  isDrawn,
  isPrimarySeries,
  type Layout,
} from "./chartLayout.ts";
import { Mark, type PrimaryMark } from "./chartMarks.ts";
import { ChartSwatch, swatchVariantFor } from "./ChartSwatch.ts";
import { HStack } from "./HStack.ts";
import {
  classOf,
  elementOf,
  layerGutter,
  type OmittedProps,
  withStyleX,
} from "./internal.ts";
import { type Scope, scopeOf } from "./scope.ts";
import { Text } from "./Text.ts";
import { VStack } from "./VStack.ts";

export const ChartTooltipPlacement = Schema.Literals([
  "auto",
  "right",
  "left",
  "top",
]);
export type ChartTooltipPlacement = typeof ChartTooltipPlacement.Type;

export const ChartTooltipProps = Schema.Struct({
  /** Chart marks to show, in card order. Defaults to all chart marks. */
  series: Schema.optional(Schema.Array(Mark)),
  /** A crosshair, or a column over bars, at the hovered row. Default `true`. */
  hoverIndicator: Schema.optional(Schema.Boolean),
  /** A ring on each series' point at the hovered row, bars aside. Default `true`. */
  showHoverDots: Schema.optional(Schema.Boolean),
  /**
   * Where the card sits against the point: `auto`, right of it and flipped
   * left when it would leave the viewport, or pinned `right`, `left` or
   * `top`. Default `auto`.
   */
  placement: Schema.optional(ChartTooltipPlacement),
});
export type ChartTooltipProps = typeof ChartTooltipProps.Type;

export const ChartTooltipOmittedProps = {
  render: {
    rule: "react-runtime",
    reason: "makeChart takes an Effect UI view outside the serializable props.",
  },
} as const satisfies OmittedProps;

// Copied from Astryx's charts 0.7.35-canary.gdc97b22 `ChartTooltip.tsx`.
const styles = stylex.create({
  card: {
    backgroundColor: colorVars["--color-background-surface"],
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: colorVars["--color-border"],
    borderRadius: radiusVars["--radius-container"],
    paddingBlockStart: spacingVars["--spacing-3"],
    paddingBlockEnd: spacingVars["--spacing-3"],
    paddingInlineStart: spacingVars["--spacing-3"],
    paddingInlineEnd: spacingVars["--spacing-3"],
    boxShadow: shadowVars["--shadow-med"],
    pointerEvents: "none",
    whiteSpace: "nowrap",
  },
  crosshair: {
    stroke: colorVars["--color-text-primary"],
    strokeWidth: 1,
  },
});

const GAP = 8;
const HOVER_DOT_RADIUS = 4;
const HOVER_DOT_STROKE = 2;
const BAND_PAD = 8;

/** Props can cross a serialization boundary, so match by value after identity. */
const selectedSeries = (
  plot: Layout,
  marks: NonNullable<ChartTooltipProps["series"]>,
) =>
  marks.flatMap((mark) => {
    const match =
      plot.series.find((s) => s.mark === mark) ??
      plot.series.find((s) => Equal.equals(s.mark, mark));
    return match === undefined ? [] : [match];
  });

export const keyboardTargets = (
  plot: Layout,
  targets: readonly ChartTarget[],
  marks: ChartTooltipProps["series"],
) => {
  if (marks === undefined || targets[0]?.mode === "row") return targets;
  const selected = new Set(selectedSeries(plot, marks));
  return targets.filter((target) => selected.has(plot.series[target.series]));
};

const shownSeries = (
  plot: Layout,
  target: ChartTarget,
  marks: ChartTooltipProps["series"],
) => {
  if (marks === undefined) return plot.series;
  const shown = selectedSeries(plot, marks);
  if (target.mode === "row") return shown;
  const picked = plot.series[target.series];
  return picked !== undefined && shown.includes(picked) ? [picked] : undefined;
};

/** One series' line in the card. */
export interface ChartTooltipRow {
  readonly key: string;
  readonly label: string;
  readonly color: string;
  readonly tag: PrimaryMark["_tag"];
  readonly text: string;
}

/**
 * The card's lines for one row: each series' label, color and value, or in
 * point mode the target's series' alone. A utility mark has none.
 */
export const tooltipRows = (
  plot: Layout,
  row: ChartRow,
  target: ChartTarget,
  shown = plot.series,
): readonly ChartTooltipRow[] =>
  shown.flatMap<ChartTooltipRow>((series) => {
    if (!isPrimarySeries(series)) return [];
    if (target.mode !== "row" && series !== plot.series[target.series])
      return [];
    const { mark, color } = series;
    if (mark._tag === "candlestick")
      return [mark.open, mark.high, mark.low, mark.close].map((key) => ({
        key,
        label: key,
        color,
        tag: mark._tag,
        text: formatValueText(row[key], mark.formatValue, plot.calendar),
      }));
    return [
      {
        key: mark.key,
        label: mark.label ?? mark.key,
        color,
        tag: mark._tag,
        text: formatValueText(row[mark.key], mark.formatValue, plot.calendar),
      },
    ];
  });

/** The dot a point-mode target picks: where it is drawn, its radius and color. */
const pickedDot = (plot: Layout, target: ChartTarget) => {
  const series = plot.series[target.series];
  const point = series?.points[target.index];
  return series?._tag === "dot" && point !== undefined && isDrawn(point)
    ? { x: point.x, y: point.y, radius: series.radius, color: series.color }
    : undefined;
};

/**
 * How far the card stays from a picked dot's center, before its 8px gap:
 * the ring's outer edge, or the dot's, whichever is farther.
 */
const clearance = (radius: number, props: ChartTooltipProps) =>
  props.showHoverDots === false
    ? radius
    : Math.max(HOVER_DOT_RADIUS + HOVER_DOT_STROKE / 2, radius);

type HoverDot<M> =
  | Html.SvgElement<M, never, SVGCircleElement, "circle">
  | Html.SvgElement<M, never, SVGPathElement, "path">;

/** The active point's x in plot units, where a row's card is anchored. */
const anchorX = (plot: Layout, target: ChartTarget) =>
  plot.series[target.series]?.points[target.index]?.x ?? Number.NaN;

/**
 * The id of the card's anchor, which names the point so each change of the
 * active point places the card again.
 */
export const tooltipAnchorId = <M>(h: Html.H<M>, target: ChartTarget) =>
  h.id(
    "chart-tooltip-anchor",
    `${String(target.index)}-${String(target.series)}-${target.mode}`,
  );

/** A picked dot's ring, and the card's anchor: a box around the dot. */
const pointMarks = <M>(
  h: Html.H<M>,
  plot: Layout,
  target: ChartTarget,
  props: ChartTooltipProps,
) => {
  const dot = pickedDot(plot, target);
  if (dot === undefined) return [];
  const edge = clearance(dot.radius, props);
  return [
    props.showHoverDots === false
      ? undefined
      : h.circle.attrs({
          cx: String(dot.x),
          cy: String(dot.y),
          r: String(HOVER_DOT_RADIUS),
          fill: "var(--color-background-surface)",
          stroke: dot.color,
          "stroke-width": String(HOVER_DOT_STROKE),
          "pointer-events": "none",
        }),
    h.rect.id(tooltipAnchorId(h, target)).attrs({
      x: String(dot.x - edge),
      y: String(dot.y - edge),
      width: String(edge * 2),
      height: String(edge * 2),
      fill: "none",
      "pointer-events": "none",
    }),
  ];
};

const pickedCell = (plot: Layout, target: ChartTarget) => {
  const series = plot.series[target.series];
  return series?._tag === "heatmapGL"
    ? series.cells.find(({ index }) => index === target.index)
    : undefined;
};

/**
 * What the active point draws in `Chart`'s tooltip layer above the axes, in
 * plot units: for a row, the hover indicator, the hover dots and the card's
 * anchor, an empty rect at the point on the plot's top edge; for a picked
 * dot, `pointMarks`.
 */
export const ChartTooltipMarks = <M>(
  h: Html.H<M>,
  plot: Layout,
  input: { readonly data: readonly ChartRow[]; readonly xKey: string },
  target: ChartTarget,
  props: ChartTooltipProps,
) => {
  const shown = shownSeries(plot, target, props.series);
  if (shown === undefined) return [];
  if (target.mode === "point") return pointMarks(h, plot, target, props);
  if (target.mode === "cell") {
    const cell = pickedCell(plot, target);
    return cell === undefined
      ? []
      : [
          h.rect.id(tooltipAnchorId(h, target)).attrs({
            x: String(cell.x),
            y: String(cell.y),
            width: String(cell.width),
            height: String(cell.height),
            fill: "none",
            stroke: props.hoverIndicator === false ? "none" : "currentColor",
            "pointer-events": "none",
          }),
        ];
  }
  const row = input.data[target.index];
  const xValue = row?.[input.xKey];
  const isMeasured = plot.width !== null;
  const { x, plotWidth, plotHeight, margin } = plot;
  const indicator = (() => {
    if (props.hoverIndicator === false || row === undefined) return undefined;
    if (xValue === null || xValue === undefined) return undefined;
    if (x._tag === "band" && shown.some(({ _tag }) => _tag === "bar")) {
      const start = x.at(String(xValue)) ?? 0;
      // A pad in pixels has no meaning in fractions of the plot.
      const pad = isMeasured ? BAND_PAD : 0;
      const left = Math.max(0, start - pad);
      const right = Math.min(plotWidth, start + x.bandwidth + pad);
      const topPad = Math.min(BAND_PAD, margin.top);
      return h.rect.attrs({
        x: String(left),
        y: String(-topPad),
        width: String(right - left),
        height: String(plotHeight + topPad),
        fill: "currentColor",
        opacity: "0.06",
        rx: isMeasured ? "4" : undefined,
        "pointer-events": "none",
      });
    }
    const at =
      x._tag === "band"
        ? (x.at(String(xValue)) ?? 0) + x.bandwidth / 2
        : x.at(typeof xValue === "number" ? xValue : Number(xValue));
    if (!Number.isFinite(at)) return undefined;
    return h.line.class(classOf(styles.crosshair)).attrs({
      x1: String(at),
      x2: String(at),
      y1: "0",
      y2: String(plotHeight),
      "pointer-events": "none",
      "vector-effect": isMeasured ? undefined : "non-scaling-stroke",
    });
  })();
  const dots =
    props.showHoverDots === false || row === undefined
      ? []
      : shown.flatMap((series): readonly HoverDot<M>[] => {
          const point = series.points[target.index];
          if (
            !isPrimarySeries(series) ||
            series._tag === "bar" ||
            point === undefined ||
            !isDrawn(point)
          )
            return [];
          const cx = String(point.x);
          const cy = String(point.y);
          if (isMeasured)
            return [
              h.circle.attrs({
                cx,
                cy,
                r: String(HOVER_DOT_RADIUS),
                fill: "var(--color-background-surface)",
                stroke: series.color,
                "stroke-width": String(HOVER_DOT_STROKE),
                "pointer-events": "none",
              }),
            ];
          // Before measuring, a ring and its fill as round points, which stay
          // round under the stretch.
          const dot = (color: string, diameter: number) =>
            h.path.attrs({
              d: `M${cx},${cy}h0`,
              stroke: color,
              "stroke-width": String(diameter),
              "stroke-linecap": "round",
              "vector-effect": "non-scaling-stroke",
              "pointer-events": "none",
            });
          return [
            dot(series.color, (HOVER_DOT_RADIUS + HOVER_DOT_STROKE / 2) * 2),
            dot(
              "var(--color-background-surface)",
              (HOVER_DOT_RADIUS - HOVER_DOT_STROKE / 2) * 2,
            ),
          ];
        });
  const at = anchorX(plot, target);
  const anchor = Number.isFinite(at)
    ? h.rect.id(tooltipAnchorId(h, target)).attrs({
        x: String(at),
        y: "0",
        width: "0",
        height: "0",
        fill: "none",
        "pointer-events": "none",
      })
    : undefined;
  return [indicator, ...dots, anchor];
};

const PLACEMENTS = {
  auto: { side: "right", align: "start", avoid: "flip" },
  right: { side: "right", align: "start", avoid: "shift" },
  left: { side: "left", align: "start", avoid: "shift" },
  top: { side: "top", align: "center", avoid: "shift" },
} as const;

export const placeTooltipArgs = (
  anchorId: string,
  placement: ChartTooltipPlacement = "auto",
  mode: ChartTarget["mode"] = "row",
  scope?: Scope,
) => {
  const { side, avoid } = PLACEMENTS[placement];
  const align = mode === "row" ? PLACEMENTS[placement].align : "center";
  return Positioning.trackArgs(
    {
      side,
      align,
      sideOffset: GAP,
      collisionPadding: layerGutter(scope, GAP),
      collisionAvoidance: {
        side: avoid,
        align: "shift",
        fallbackAxisSide: "none",
      },
      positionMethod: "fixed",
    },
    { side, anchorSelector: `[id="${anchorId}"]` },
  );
};

interface CardInput {
  readonly data: readonly ChartRow[];
  readonly xKey: string;
  readonly tooltip?: boolean | ChartTooltipProps | undefined;
  readonly formatXValue?: ValueFormat | undefined;
}

/**
 * What the card says for the active point: its x as a heading, then its
 * lines, each labelled when the chart has more than one primary series.
 * `undefined` when the point is not drawn.
 */
const cardContent = (
  plot: Layout,
  input: CardInput,
  target: ChartTarget,
  marks: ChartTooltipProps["series"],
) => {
  const row = input.data[target.index];
  const shown = shownSeries(plot, target, marks);
  if (shown === undefined) return undefined;
  const labels = target.mode === "point" ? plot.series : shown;
  if (target.mode === "cell") {
    const series = plot.series[target.series];
    if (
      row === undefined ||
      series?._tag !== "heatmapGL" ||
      pickedCell(plot, target) === undefined
    )
      return undefined;
    const raw = row[series.mark.key];
    const value = typeof raw === "number" && Number.isFinite(raw) ? raw : 0;
    return {
      heading: `${formatValueText(row[series.mark.yKey], undefined)}, ${formatValueText(row[input.xKey], input.formatXValue, plot.calendar)}`,
      rows: [
        {
          key: series.mark.key,
          label: series.mark.label ?? series.mark.key,
          color: series.color,
          tag: series.mark._tag,
          text: formatValueText(value, series.mark.formatValue, plot.calendar),
        },
      ],
      isLabelled: true,
    };
  }
  const isDrawnPoint =
    target.mode === "point"
      ? pickedDot(plot, target) !== undefined
      : Number.isFinite(anchorX(plot, target));
  if (row === undefined || !isDrawnPoint) return undefined;
  return {
    heading: formatValueText(
      row[input.xKey],
      input.formatXValue,
      plot.calendar,
    ),
    rows: tooltipRows(plot, row, target, shown),
    isLabelled:
      labels.filter(isPrimarySeries).length > 1 ||
      labels.some((series) => series._tag === "candlestick"),
  };
};

/** The card's text as one line, for a live region to announce. */
export const tooltipText = (
  plot: Layout,
  input: CardInput,
  target: ChartTarget,
) => {
  const content = cardContent(
    plot,
    input,
    target,
    typeof input.tooltip === "object" ? input.tooltip.series : undefined,
  );
  return content === undefined
    ? ""
    : [
        content.heading,
        ...content.rows.map(({ label, text }) =>
          content.isLabelled ? `${label} ${text}` : text,
        ),
      ].join(", ");
};

/** Return null to hide the card while keeping the active marks. */
export type ChartTooltipRender = <M>(
  h: Html.H<M>,
  x: ChartValue | undefined,
  rows: readonly (ChartTooltipRow & {
    readonly value: ChartValue | undefined;
  })[],
) => View.Input<M>;

/**
 * The card for the active point: its x as a heading, then each series'
 * swatch, label and value, or with one series its value alone. A manual
 * popover in the top layer, placed against the anchor `ChartTooltipMarks`
 * draws.
 */
export const ChartTooltipCard = <M>(
  h: Html.H<M>,
  plot: Layout,
  input: CardInput,
  target: ChartTarget,
  props: ChartTooltipProps,
  render?: ChartTooltipRender,
) => {
  const content = cardContent(plot, input, target, props.series);
  if (content === undefined) return undefined;
  const { heading, rows, isLabelled } = content;
  const [only] = rows;
  const datum = input.data[target.index];
  const body =
    render === undefined
      ? VStack(h, { gap: 2 }).children(
          Text(h, { type: "body", weight: "semibold" }).children(heading),
          only !== undefined && rows.length === 1 && !isLabelled
            ? Text(h, { type: "supporting" }).children(only.text)
            : VStack(h, { gap: 2 }).children(
                ...rows.map((line) =>
                  HStack(h, { gap: 2, vAlign: "center" }).children(
                    ChartSwatch(h, {
                      color: line.color,
                      variant: swatchVariantFor(line.tag),
                    }),
                    Text(h, { type: "supporting" }).children(line.label),
                    Text(h, {
                      type: "supporting",
                      weight: "semibold",
                    }).children(line.text),
                  ),
                ),
              ),
        )
      : render(
          h,
          datum?.[input.xKey],
          rows.map((row) => ({ ...row, value: datum?.[row.key] })),
        );
  if (body === null || body === undefined || body === false) return undefined;
  const args = placeTooltipArgs(
    tooltipAnchorId(h, target),
    props.placement,
    target.mode,
    scopeOf(h),
  );

  return withStyleX(elementOf(h, "div"), [
    layerTextReset.reset,
    overlayPaddingReset.reset,
    styles.card,
  ])
    .attr("style", Positioning.positionerStyle(args.positionMethod))
    .popover("manual", true)
    .onMount(
      Positioning.TrackPosition(args).pipe(Mount.map(() => Component.noop)),
    )
    .children(elementOf(h, "div").attr("role", "tooltip").children(body));
};
