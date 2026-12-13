// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChartTooltip`, ported from `@astryxdesign/charts`
 * 0.7.24-canary.ge73b067 `ChartTooltip.tsx` and `tooltip.ts`: at the hovered
 * row, a crosshair through it, or a soft column over a bar chart's band, a ring
 * on each series' point but a bar's, and a card with the row's x and each
 * series' value. A utility mark gets no ring and no line in the card, though
 * its points count toward the nearest row, as in Astryx. Astryx's tooltip is
 * `Chart`'s `tooltip` prop or a child it reads the chart's context from; here
 * it is `Chart`'s `tooltip` prop, this config, and `Chart` holds the hovered
 * point and draws it.
 *
 * Astryx places the card in its fixed layer by measuring it: right of the
 * point, flipped left when it would leave the viewport, kept 8px inside.
 * Here the card is a manual popover the kit's `trackPosition` places the
 * same way, against an anchor at the hovered point.
 *
 * Left out: `render`, a function, and `series`, which `Chart` passes. Astryx
 * has no keyboard access to the tooltip, so neither does this one. Point
 * mode (`pointPick.ts`): on a chart whose series are all dots, Astryx gives a
 * hovering mouse or pen the nearest dot within its radius plus 8px, a card
 * with that series alone centered beside the dot, its ring and no
 * crosshair; here such a chart keeps the hovered row's tooltip.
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
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import type * as Html from "effect/ui/html/Html";
import * as Positioning from "effect/ui/kit/Positioning";
import * as Mount from "effect/ui/Mount";

import { formatValueText, type ValueFormat } from "./chartFormat.ts";
import {
  type ChartRow,
  isDrawn,
  isPrimarySeries,
  type Layout,
} from "./chartLayout.ts";
import type { PrimaryMark } from "./chartMarks.ts";
import { ChartSwatch, swatchVariantFor } from "./ChartSwatch.ts";
import { HStack } from "./HStack.ts";
import {
  classOf,
  elementOf,
  type OmittedProps,
  withStyleX,
} from "./internal.ts";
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
  series: {
    rule: "out-of-scope",
    reason: "`Chart` passes its own series; the tooltip is its `tooltip` prop.",
  },
  render: {
    rule: "react-runtime",
    reason: "A function returning React content; props here are data.",
  },
} as const satisfies OmittedProps;

/** The point under the pointer: a row, and the series whose point it is. */
export const ChartHover = Schema.Struct({
  index: Schema.Int,
  series: Schema.Int,
});
export type ChartHover = typeof ChartHover.Type;

// Copied from Astryx's charts 0.7.24-canary.ge73b067 `ChartTooltip.tsx`.
const styles = stylex.create({
  card: {
    backgroundColor: colorVars["--color-background-popover"],
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: colorVars["--color-border"],
    borderRadius: radiusVars["--radius-container"],
    paddingBlockStart: spacingVars["--spacing-2"],
    paddingBlockEnd: spacingVars["--spacing-2"],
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

/** One series' line in the card. */
export interface ChartTooltipRow {
  readonly key: string;
  readonly label: string;
  readonly color: string;
  readonly tag: PrimaryMark["_tag"];
  readonly text: string;
}

/**
 * The card's lines for one row: each series' label, color and value. A
 * utility mark has none.
 */
export const tooltipRows = (
  plot: Layout,
  row: ChartRow,
): readonly ChartTooltipRow[] =>
  plot.series.filter(isPrimarySeries).map(({ mark, color }) => ({
    key: mark.key,
    label: mark.label ?? mark.key,
    color,
    tag: mark._tag,
    text: formatValueText(row[mark.key], mark.formatValue),
  }));

type HoverDot<M> =
  | Html.SvgElement<M, never, SVGCircleElement, "circle">
  | Html.SvgElement<M, never, SVGPathElement, "path">;

/** The hovered point's x in plot units, where the card is anchored. */
const anchorX = (plot: Layout, hover: ChartHover) =>
  plot.series[hover.series]?.points[hover.index]?.x ?? Number.NaN;

/**
 * Where the card's anchor sits: an empty rect at the hovered point, on the
 * plot's top edge, whose id names the point so each hover places the card
 * again.
 */
export const tooltipAnchorId = <M>(h: Html.H<M>, hover: ChartHover) =>
  h.id(
    "chart-tooltip-anchor",
    `${String(hover.index)}-${String(hover.series)}`,
  );

/**
 * The hover indicator, the hover dots and the card's anchor, in plot units,
 * for `Chart`'s tooltip layer above the axes.
 */
export const ChartTooltipMarks = <M>(
  h: Html.H<M>,
  plot: Layout,
  input: { readonly data: readonly ChartRow[]; readonly xKey: string },
  hover: ChartHover,
  props: ChartTooltipProps,
) => {
  const row = input.data[hover.index];
  const xValue = row?.[input.xKey];
  const isMeasured = plot.width !== null;
  const { x, plotWidth, plotHeight, margin } = plot;
  const indicator = (() => {
    if (props.hoverIndicator === false || row === undefined) return undefined;
    if (xValue === null || xValue === undefined) return undefined;
    if (x._tag === "band" && plot.series.some(({ _tag }) => _tag === "bar")) {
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
      : plot.series.flatMap((series): readonly HoverDot<M>[] => {
          const point = series.points[hover.index];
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
  const at = anchorX(plot, hover);
  const anchor = Number.isFinite(at)
    ? h.rect.id(tooltipAnchorId(h, hover)).attrs({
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

/** Places the card against its anchor and reports nothing back. */
export const PlaceTooltip = Mount.makeStream(
  "Chart.PlaceTooltip",
  { args: Positioning.TrackPositionArgs },
  (node: HTMLElement, args, changes) =>
    Positioning.trackPosition(node, args, changes).pipe(Stream.drain),
);

const PLACEMENTS = {
  auto: { side: "right", align: "start", avoid: "flip" },
  right: { side: "right", align: "start", avoid: "shift" },
  left: { side: "left", align: "start", avoid: "shift" },
  top: { side: "top", align: "center", avoid: "shift" },
} as const;

/**
 * Where `PlaceTooltip` puts the card against the anchor with id `anchorId`:
 * Astryx's placement, 8px from the point and from the viewport's edges.
 */
export const placeTooltipArgs = (
  anchorId: string,
  placement: ChartTooltipPlacement = "auto",
) => {
  const { side, align, avoid } = PLACEMENTS[placement];
  return Positioning.trackArgs(
    {
      side,
      align,
      sideOffset: GAP,
      collisionPadding: GAP,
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

/**
 * The card for the hovered row: its x as a heading, then each series'
 * swatch, label and value, or with one series its value alone. A manual
 * popover in the top layer, placed against the anchor `ChartTooltipMarks`
 * draws.
 */
export const ChartTooltipCard = <M>(
  h: Html.H<M>,
  plot: Layout,
  input: {
    readonly data: readonly ChartRow[];
    readonly xKey: string;
    readonly formatXValue?: ValueFormat | undefined;
  },
  hover: ChartHover,
  props: ChartTooltipProps,
) => {
  const row = input.data[hover.index];
  if (row === undefined || !Number.isFinite(anchorX(plot, hover)))
    return undefined;
  const rows = tooltipRows(plot, row);
  const args = placeTooltipArgs(tooltipAnchorId(h, hover), props.placement);
  const [only] = rows;
  return withStyleX(
    elementOf(h, "div"),
    [layerTextReset.reset, overlayPaddingReset.reset, styles.card],
    // `Positioning.positionerStyle`'s declarations, which `trackPosition`
    // writes `left` and `top` beside.
    {
      position: args.positionMethod,
      inset: "auto",
      margin: "0",
      "--available-width": "100vw",
      "--available-height": "100vh",
    },
  )
    .popover("manual", true)
    .onMount(PlaceTooltip(args))
    .children(
      elementOf(h, "div")
        .attr("role", "tooltip")
        .children(
          VStack(h, { gap: 1 }).children(
            Text(h, { type: "body", weight: "semibold" }).children(
              formatValueText(row[input.xKey], input.formatXValue),
            ),
            only !== undefined && rows.length === 1
              ? Text(h, { type: "supporting" }).children(only.text)
              : VStack(h, { gap: 1 }).children(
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
          ),
        ),
    );
};
