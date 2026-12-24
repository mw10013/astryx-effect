// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChartLegend`, ported from `@astryxdesign/charts`
 * 0.7.35-canary.gdc97b22 `ChartLegend.tsx` and `legend.ts`: a list of series,
 * each a swatch and its label, in a wrapping row above or below a chart or a
 * column beside it. `Chart` draws it from its `legend` prop, with an item per
 * series unless the prop names its own, and it works alone anywhere a key is
 * needed.
 */

import * as Schema from "effect/Schema";
import type * as Html from "effect/ui/html/Html";

import { isPrimarySeries, type SeriesLayout } from "./chartLayout.ts";
import { ChartSwatch, swatchVariantFor } from "./ChartSwatch.ts";
import { HStack } from "./HStack.ts";
import type { OmittedProps } from "./internal.ts";
import { Text } from "./Text.ts";
import { VStack } from "./VStack.ts";

export const ChartLegendItem = Schema.Struct({
  label: Schema.String,
  /** Any CSS color, typically the series' color. */
  color: Schema.String,
  /** The series' mark: `bar` draws a square swatch, any other a line. */
  type: Schema.optional(Schema.String),
});
export type ChartLegendItem = typeof ChartLegendItem.Type;

export const ChartLegendPosition = Schema.Literals([
  "top",
  "bottom",
  "start",
  "end",
]);
export type ChartLegendPosition = typeof ChartLegendPosition.Type;

export const ChartLegendAlignment = Schema.Literals(["start", "center", "end"]);
export type ChartLegendAlignment = typeof ChartLegendAlignment.Type;

export const ChartLegendProps = Schema.Struct({
  /** The entries. Inside `Chart`, one per series by default. */
  items: Schema.optional(Schema.Array(ChartLegendItem)),
  /** Where it sits against the chart. Default `bottom`. */
  position: Schema.optional(ChartLegendPosition),
  /** Where its entries gather along it. Default `start`. */
  alignment: Schema.optional(ChartLegendAlignment),
});
export type ChartLegendProps = typeof ChartLegendProps.Type;

export const ChartLegendOmittedProps = {} as const satisfies OmittedProps;

/**
 * An entry per series: its label, or else its key, and its color. A utility
 * mark has none.
 */
export const legendItems = (
  series: readonly SeriesLayout[],
): readonly ChartLegendItem[] =>
  series.filter(isPrimarySeries).map(({ mark, color }) => ({
    label: mark.label ?? mark.key,
    color,
    type: mark._tag,
  }));

/** Whether `position` puts the legend beside the chart. */
export const isSideLegend = (position: ChartLegendPosition | undefined) =>
  position === "start" || position === "end";

/** The legend, or nothing when it has no entries. */
export const ChartLegend = <M>(h: Html.H<M>, props: ChartLegendProps) => {
  const { items = [], alignment = "start" } = props;
  if (items.length === 0) return undefined;
  const entries = items.map((item) =>
    HStack(h, { gap: 1, vAlign: "center" })
      .attr("role", "listitem")
      .children(
        ChartSwatch(h, {
          color: item.color,
          variant: swatchVariantFor(item.type),
        }),
        Text(h, { type: "supporting" }).children(item.label),
      ),
  );
  const list = isSideLegend(props.position)
    ? VStack(h, { gap: 3, hAlign: alignment })
    : HStack(h, { gap: 3, justify: alignment, vAlign: "center", wrap: "wrap" });
  return list
    .attrs({ role: "list", "aria-label": "Chart legend" })
    .children(...entries);
};
