// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * A region a `ResizeHandle` resizes, as the caller's Model holds it: its size,
 * the bounds of that size, and whether it is collapsed. The same value goes to
 * the handle and to what it sizes, a `LayoutPanel`'s `resizable` or any
 * element's width or height through `regionSize`.
 *
 * It takes the options of Astryx 0.7.35 `Resizable/useResizable.ts` that
 * describe the region. A size resolves and clamps as in
 * `Resizable/resizableModel.ts`.
 */

import * as Schema from "effect/Schema";

export { percent, pixel } from "@astryxdesign/core/Resizable/utils";

const Pixel = Schema.Struct({
  type: Schema.Literal("pixel"),
  value: Schema.Number,
});

/**
 * Pixels, a share of the region's `basis` such as `"58%"`, or a share with a
 * pixel floor or ceiling, `percent(58, { min: pixel(320) })`. With both, the
 * ceiling wins over a larger floor.
 */
export const ResizableSize = Schema.Union([
  Schema.Number,
  Schema.TemplateLiteral([Schema.Number, "%"]),
  Schema.Struct({
    type: Schema.Literal("percent"),
    value: Schema.Number,
    min: Schema.optional(Pixel),
    max: Schema.optional(Pixel),
  }),
]);
export type ResizableSize = typeof ResizableSize.Type;

/**
 * - `size`: the size while expanded. A percentage follows its basis until the
 *   user first resizes the region, which gives pixels.
 * - `minSize`: 50 by default.
 * - `maxSize`: none by default. It wins over a larger `minSize`.
 * - `snaps`: the only pixel sizes the region rests at.
 * - `collapsible`: whether the user can collapse the region to 0.
 * - `collapsed`: ignored unless `collapsible`.
 * - `collapsedSize`: letting go below this many pixels collapses the region,
 *   40 by default.
 * - `direction`: `horizontal`, the default, sizes the width.
 * - `basis`: what a percentage is a share of, the `viewport` by default, or
 *   the `container`, the handle's parent element.
 */
export const ResizableRegion = Schema.Struct({
  size: ResizableSize,
  minSize: Schema.optional(ResizableSize),
  maxSize: Schema.optional(ResizableSize),
  snaps: Schema.optional(Schema.Array(Schema.Number)),
  collapsible: Schema.optional(Schema.Boolean),
  collapsed: Schema.optional(Schema.Boolean),
  collapsedSize: Schema.optional(Schema.Number),
  direction: Schema.optional(Schema.Literals(["horizontal", "vertical"])),
  basis: Schema.optional(Schema.Literals(["viewport", "container"])),
});
export type ResizableRegion = typeof ResizableRegion.Type;

const DEFAULT_MIN = 50;
const DEFAULT_COLLAPSED_SIZE = 40;
/** Stands in for the basis until the browser measures it, as in Astryx. */
const SERVER_BASIS = 1200;

export const isRegionCollapsed = (region: ResizableRegion): boolean =>
  region.collapsible === true && region.collapsed === true;

const toPixels = (size: ResizableSize, basis: number): number => {
  if (typeof size === "number") return size;
  if (typeof size === "string") {
    return Math.round((Number(size.slice(0, -1)) / 100) * basis);
  }
  const share = Math.round((size.value / 100) * basis);
  return Math.min(
    size.max?.value ?? Number.POSITIVE_INFINITY,
    Math.max(size.min?.value ?? 0, share),
  );
};

/** A region's sizes in pixels. */
export interface RegionPixels {
  /** The size while expanded, even when the region is collapsed. */
  readonly expanded: number;
  readonly min: number;
  readonly max: number;
  readonly collapsedSize: number;
}

/** The nearest size to `size` the region can rest at. */
export const restingSize = (
  { snaps = [] }: ResizableRegion,
  { min, max }: Pick<RegionPixels, "min" | "max">,
  size: number,
): number => {
  const bounded = (value: number) => Math.min(max, Math.max(min, value));
  const target = bounded(size);
  let nearest: number | undefined;
  for (const snap of snaps) {
    if (
      nearest === undefined ||
      Math.abs(target - snap) < Math.abs(target - nearest)
    ) {
      nearest = snap;
    }
  }
  return bounded(nearest ?? target);
};

export const regionPixels = (
  region: ResizableRegion,
  basis: number | null,
): RegionPixels => {
  const from = basis ?? SERVER_BASIS;
  const min = toPixels(region.minSize ?? DEFAULT_MIN, from);
  const max =
    region.maxSize === undefined
      ? Number.POSITIVE_INFINITY
      : toPixels(region.maxSize, from);
  const size = toPixels(region.size, from);
  return {
    // CSS can't round a share to the nearest snap, so `regionSize` doesn't.
    expanded: restingSize(
      typeof region.size === "number" ? region : { ...region, snaps: [] },
      { min, max },
      size,
    ),
    min,
    max,
    collapsedSize: region.collapsedSize ?? DEFAULT_COLLAPSED_SIZE,
  };
};

const toCss = (size: ResizableSize, unit: string): string => {
  if (typeof size === "number") return `${String(size)}px`;
  if (typeof size === "string") return size.slice(0, -1) + unit;
  const share = `${String(size.value)}${unit}`;
  const floored =
    size.min === undefined
      ? share
      : `max(${share}, ${String(size.min.value)}px)`;
  return size.max === undefined
    ? floored
    : `min(${floored}, ${String(size.max.value)}px)`;
};

/**
 * The CSS width or height of the region, `0` while it is collapsed. A
 * percentage stays one, so the server draws the size the browser will.
 */
export const regionSize = (region: ResizableRegion): number | string => {
  if (isRegionCollapsed(region)) return 0;
  const { size, minSize = DEFAULT_MIN, maxSize } = region;
  if (
    typeof size === "number" &&
    typeof minSize === "number" &&
    (maxSize === undefined || typeof maxSize === "number")
  ) {
    return regionPixels(region, null).expanded;
  }
  const unit =
    region.basis === "container"
      ? "%"
      : region.direction === "vertical"
        ? "vh"
        : "vw";
  const floored = `max(${toCss(minSize, unit)}, ${toCss(size, unit)})`;
  return maxSize === undefined
    ? floored
    : `min(${toCss(maxSize, unit)}, ${floored})`;
};
