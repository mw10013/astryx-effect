// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChartSwatch`, ported from `@astryxdesign/charts`
 * 0.7.35-canary.gdc97b22 `ChartSwatch.tsx`: a series' color as a square chip,
 * for a bar, or a short stroke, for any other mark. The tooltip and the legend
 * draw it beside each series' label, and it works alone anywhere a series needs
 * a marker.
 */

import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import type * as Html from "effect/ui/html/Html";

import { elementOf, type OmittedProps, withStyleX } from "./internal.ts";

export const ChartSwatchVariant = Schema.Literals(["square", "line"]);
export type ChartSwatchVariant = typeof ChartSwatchVariant.Type;

export const ChartSwatchProps = Schema.Struct({
  /** Any CSS color, typically the series' color. */
  color: Schema.String,
  /** Default `square`. */
  variant: Schema.optional(ChartSwatchVariant),
});
export type ChartSwatchProps = typeof ChartSwatchProps.Type;

export const ChartSwatchOmittedProps = {} as const satisfies OmittedProps;

// Copied from Astryx's charts 0.7.35-canary.gdc97b22 `ChartSwatch.tsx`.
const styles = stylex.create({
  base: {
    flexShrink: 0,
  },
  square: {
    width: 8,
    height: 8,
    borderRadius: "var(--radius-data-key, 2px)",
    marginInline: 1,
  },
  line: {
    width: 10,
    height: 3,
    borderRadius: 1.5,
  },
  fill: (color: string) => ({
    backgroundColor: color,
  }),
});

/** A bar's swatch is a square; every other mark's is a line. */
export const swatchVariantFor = (tag: string | undefined): ChartSwatchVariant =>
  tag === "bar" ? "square" : "line";

/** A series' color marker, hidden from assistive technology. */
export const ChartSwatch = <M>(h: Html.H<M>, props: ChartSwatchProps) =>
  withStyleX(elementOf(h, "div"), [
    styles.base,
    styles[props.variant ?? "square"],
    styles.fill(props.color),
  ]).attr("aria-hidden", "true");
