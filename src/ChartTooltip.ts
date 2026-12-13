// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChartTooltip`, ported from `@astryxdesign/charts`
 * 0.7.24-canary.ge73b067 `ChartTooltip.tsx` and `tooltip.ts`: at the hovered
 * row, a crosshair through it, or a soft column over a bar chart's band, a ring
 * on each series' point but a bar's, and a card with the row's x and each
 * series' value. A utility mark gets no ring and no line in the card, though
 * its points count toward the nearest row, as in Astryx. Astryx's tooltip is
 * `Chart`'s `tooltip` prop or a child it reads the chart's context from; here
 * it is `Chart`'s `tooltip` prop, this config, and `Chart` holds the active
 * point and draws it.
 *
 * Astryx places the card in its fixed layer by measuring it: right of the
 * point, flipped left when it would leave the viewport, kept 8px inside.
 * Here the card is a manual popover the kit's `trackPosition` places the
 * same way, against an anchor at the active point.
 *
 * Point mode, as Astryx's `pointPick.ts`: on a measured chart whose primary
 * series are all dots, the active point is one dot, which a hovering mouse
 * or pen picks within its radius plus 8px, `Chart` reading the pointer's
 * native buttons and pressure as Astryx does. The card shows that series
 * alone, centered beside the dot, with a ring on it and no crosshair. A touch
 * or a pen in contact keeps the row's tooltip.
 *
 * `Chart` also moves the active point by keyboard, which Astryx's tooltip,
 * pointer-only, lacks; the card follows it as it follows the pointer.
 *
 * Left out: `render`, a function, and `series`, which `Chart` passes.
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
  type ChartTarget,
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
 * The card's lines for one row: each series' label, color and value, or in
 * point mode the target's series' alone. A utility mark has none.
 */
export const tooltipRows = (
  plot: Layout,
  row: ChartRow,
  target: ChartTarget,
): readonly ChartTooltipRow[] =>
  plot.series.flatMap((series, s) => {
    if (!isPrimarySeries(series)) return [];
    if (target.mode === "point" && s !== target.series) return [];
    const { mark, color } = series;
    return [
      {
        key: mark.key,
        label: mark.label ?? mark.key,
        color,
        tag: mark._tag,
        text: formatValueText(row[mark.key], mark.formatValue),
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
  if (target.mode === "point") return pointMarks(h, plot, target, props);
  const row = input.data[target.index];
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
 * Astryx's placement, 8px from the point and from the viewport's edges, and
 * centered on a picked dot.
 */
export const placeTooltipArgs = (
  anchorId: string,
  placement: ChartTooltipPlacement = "auto",
  mode: ChartTarget["mode"] = "row",
) => {
  const { side, avoid } = PLACEMENTS[placement];
  const align = mode === "point" ? "center" : PLACEMENTS[placement].align;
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

interface CardInput {
  readonly data: readonly ChartRow[];
  readonly xKey: string;
  readonly formatXValue?: ValueFormat | undefined;
}

/**
 * What the card says for the active point: its x as a heading, then its
 * lines, each labelled when the chart has more than one primary series.
 * `undefined` when the point is not drawn.
 */
const cardContent = (plot: Layout, input: CardInput, target: ChartTarget) => {
  const row = input.data[target.index];
  const isDrawnPoint =
    target.mode === "point"
      ? pickedDot(plot, target) !== undefined
      : Number.isFinite(anchorX(plot, target));
  if (row === undefined || !isDrawnPoint) return undefined;
  return {
    heading: formatValueText(row[input.xKey], input.formatXValue),
    rows: tooltipRows(plot, row, target),
    isLabelled: plot.series.filter(isPrimarySeries).length > 1,
  };
};

/** The card's text as one line, for a live region to announce. */
export const tooltipText = (
  plot: Layout,
  input: CardInput,
  target: ChartTarget,
) => {
  const content = cardContent(plot, input, target);
  return content === undefined
    ? ""
    : [
        content.heading,
        ...content.rows.map(({ label, text }) =>
          content.isLabelled ? `${label} ${text}` : text,
        ),
      ].join(", ");
};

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
) => {
  const content = cardContent(plot, input, target);
  if (content === undefined) return undefined;
  const { heading, rows, isLabelled } = content;
  const args = placeTooltipArgs(
    tooltipAnchorId(h, target),
    props.placement,
    target.mode,
  );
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
            Text(h, { type: "body", weight: "semibold" }).children(heading),
            only !== undefined && rows.length === 1 && !isLabelled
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
