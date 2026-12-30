// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's chart colors, from `@astryxdesign/charts` 0.7.35-canary.gdc97b22
 * `getChartColors.ts` and `markColor.ts`: the categorical palette in its
 * order, and the color a series without one takes. Astryx resolves each
 * token to its value in the current theme; here each stays a
 * `var(--color-data-*)`, so the browser follows a theme or color-mode change.
 */

import {
  type DefinedTheme,
  resolveThemeTokens,
  tokenVar,
} from "@astryxdesign/core/theme";
import type { DataTokenName } from "@astryxdesign/core/theme/dataTokens.stylex";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import {
  formatColor,
  formatHex,
  parseColor,
  parseHex,
} from "@astryxdesign/core/utils";

const CATEGORIES = [
  "blue",
  "orange",
  "purple",
  "green",
  "pink",
  "cyan",
  "red",
  "teal",
  "brown",
  "indigo",
] as const;

export const CATEGORICAL: readonly string[] = CATEGORIES.map((hue) =>
  tokenVar(`--color-data-categorical-${hue}`),
);

/** The color of a series whose given color is blank. */
export const DEFAULT_SERIES_COLOR: string = colorVars["--color-accent"];

/**
 * Each series' color: its own, or else the next palette slot, counting only
 * the series without one, so adding a colored series moves no other color.
 */
export const seriesColors = (
  colors: readonly (string | readonly string[] | undefined)[],
): readonly string[] => {
  let slot = 0;
  return colors.map((color) => {
    if (typeof color !== "string") {
      const next =
        CATEGORICAL[slot % CATEGORICAL.length] ?? DEFAULT_SERIES_COLOR;
      slot += 1;
      return next;
    }
    return color.trim() === "" ? DEFAULT_SERIES_COLOR : color;
  });
};

const HUES = [
  "blue",
  "shamrock",
  "orange",
  "pink",
  "purple",
  "red",
  "teal",
  "yellow",
  "gray",
] as const;
export type SequentialHue = (typeof HUES)[number];

const STEPS = ["5", "4", "3", "2", "1"] as const;
const MAX_STOPS = 65_536;

const isCount = (count: number) =>
  Number.isInteger(count) && count > 0 && count <= MAX_STOPS;

type PaletteToken =
  | DataTokenName
  | Extract<keyof typeof colorVars, `--${string}`>;
type ResolveColor = (token: PaletteToken) => string;
type MixColors = (first: string, second: string, fraction: number) => string;

const sample = (stops: readonly string[], count: number, mix: MixColors) => {
  if (!isCount(count)) return [];
  const end = stops.length - 1;
  if (count === 1) return [stops[Math.floor(end / 2)] ?? DEFAULT_SERIES_COLOR];
  return Array.from({ length: count }, (_, index) => {
    const offset = (index * end) / (count - 1);
    if (count <= stops.length)
      return stops[Math.round(offset)] ?? DEFAULT_SERIES_COLOR;
    const left = Math.floor(offset);
    const first = stops[left] ?? DEFAULT_SERIES_COLOR;
    const second = stops[left + 1] ?? first;
    return left === offset ? first : mix(first, second, offset - left);
  });
};

const ramp = (hue: SequentialHue, resolve: ResolveColor) =>
  STEPS.map((step) => resolve(`--color-data-${hue}-${step}`));

const mixCss: MixColors = (first, second, fraction) =>
  `color-mix(in srgb, ${first}, ${second} ${String(fraction * 100)}%)`;

const mixHex: MixColors = (first, second, fraction) => {
  const a = parseHex(first);
  const b = parseHex(second);
  if (a === null || b === null) return fraction < 0.5 ? first : second;
  const between = (a: number, b: number) => a + (b - a) * fraction;
  return formatHex(between(a.r, b.r), between(a.g, b.g), between(a.b, b.b));
};

/** A sequential ramp whose CSS colors follow the nearest theme. */
export const sequentialChartColors = (hue: SequentialHue, count: number) =>
  sample(ramp(hue, tokenVar), count, mixCss);

const alpha = (value: string, opacity: number) => {
  const color = parseColor(value) ?? parseHex(value);
  return color === null
    ? value
    : formatColor({
        ...color,
        a: Number.isFinite(opacity) ? Math.max(0, Math.min(1, opacity)) : 1,
      });
};

/** Resolves chart colors for a specific theme and mode. */
export const getChartColors = (
  theme: Pick<
    DefinedTheme,
    "name" | "tokens" | "localTokens" | "__inputTokens"
  >,
  mode: "light" | "dark" = "light",
) => {
  const tokens = resolveThemeTokens(theme, { mode });
  const resolve: ResolveColor = (token) => tokens[token] ?? "";
  const colors = CATEGORIES.map((hue) =>
    resolve(`--color-data-categorical-${hue}`),
  );
  const sequential = (hue: SequentialHue, count: number) =>
    sample(ramp(hue, resolve), count, mixHex);
  const diverging = (
    negativeHue: SequentialHue,
    positiveHue: SequentialHue,
    count: number,
    midpoint = resolve("--color-data-gray-1"),
  ) => {
    if (!isCount(count)) return [];
    const half = Math.floor(count / 2);
    return [
      ...sequential(negativeHue, half),
      ...(count % 2 === 1 ? [midpoint] : []),
      ...sequential(positiveHue, half).toReversed(),
    ];
  };
  return {
    categorical: (count: number) =>
      isCount(count)
        ? Array.from(
            { length: count },
            (_, index) => colors[index % colors.length] ?? "",
          )
        : [],
    sequential: Object.fromEntries(
      HUES.map((hue) => [hue, (count: number) => sequential(hue, count)]),
    ) as Record<SequentialHue, (count: number) => string[]>,
    diverging: {
      positiveNegative: (count: number) => diverging("shamrock", "red", count),
      coldHot: (count: number) => diverging("blue", "red", count),
      custom: diverging,
    },
    semantic: {
      positive: resolve("--color-data-categorical-green"),
      negative: resolve("--color-data-categorical-red"),
      warning: resolve("--color-data-categorical-orange"),
      neutral: resolve("--color-data-neutral"),
    },
    structural: {
      axis: resolve("--color-border-emphasized"),
      grid: resolve("--color-border"),
      tick: resolve("--color-border-emphasized"),
      label: resolve("--color-text-secondary"),
    },
    alpha,
  };
};
