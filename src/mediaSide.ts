// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Which media side text takes on a painted surface. Copied from Astryx 0.7.35
 * `hooks/mediaSide.ts` and `theme/contrast.ts`, which it keeps private.
 */

import type { parseColor } from "@astryxdesign/core/utils";

type Rgba = NonNullable<ReturnType<typeof parseColor>>;

export type MediaSide = "dark" | "light" | "off";

/** WCAG's contrast for large text. */
const AMBIENT_READS_AT = 3;

const luminance = ({ r, g, b }: Rgba): number => {
  const channel = (value: number) => {
    const s = value / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

export const paintOver = (top: Rgba, opaque: Rgba): Rgba => {
  const mix = (a: number, b: number) => a * top.a + b * (1 - top.a);
  return {
    r: mix(top.r, opaque.r),
    g: mix(top.g, opaque.g),
    b: mix(top.b, opaque.b),
    a: 1,
  };
};

const contrast = (text: Rgba, surface: Rgba): number => {
  const a = luminance(paintOver(text, surface));
  const b = luminance(surface);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

export interface PaintedColors {
  readonly surface: Rgba;
  /** The text color outside any media side. */
  readonly ambient: Rgba | null;
  readonly onDark: Rgba;
  readonly onLight: Rgba;
}

/** `off` where the surface's own text reads, else the side that reads best. */
export const mediaSideOf = ({
  surface,
  ambient,
  onDark,
  onLight,
}: PaintedColors): MediaSide => {
  if (ambient !== null && contrast(ambient, surface) >= AMBIENT_READS_AT)
    return "off";
  return contrast(onDark, surface) >= contrast(onLight, surface)
    ? "dark"
    : "light";
};
