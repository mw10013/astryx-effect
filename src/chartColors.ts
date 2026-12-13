// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's chart colors, from `@astryxdesign/charts` 0.7.24-canary.ge73b067
 * `getChartColors.ts` and `markColor.ts`: the categorical palette in its
 * order, and the color a series without one takes. Astryx resolves each
 * token to its value in the current theme; here each stays a
 * `var(--color-data-*)`, so the browser follows a theme or color-mode change.
 */

import { dataVars } from "@astryxdesign/core/theme/dataTokens.stylex";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";

export const CATEGORICAL: readonly string[] = [
  dataVars["--color-data-categorical-blue"],
  dataVars["--color-data-categorical-orange"],
  dataVars["--color-data-categorical-purple"],
  dataVars["--color-data-categorical-green"],
  dataVars["--color-data-categorical-pink"],
  dataVars["--color-data-categorical-cyan"],
  dataVars["--color-data-categorical-red"],
  dataVars["--color-data-categorical-teal"],
  dataVars["--color-data-categorical-brown"],
  dataVars["--color-data-categorical-indigo"],
];

/** The color of a series whose given color is blank. */
export const DEFAULT_SERIES_COLOR: string = colorVars["--color-accent"];

/**
 * Each series' color: its own, or else the next palette slot, counting only
 * the series without one, so adding a colored series moves no other color.
 */
export const seriesColors = (
  colors: readonly (string | undefined)[],
): readonly string[] => {
  let slot = 0;
  return colors.map((color) => {
    if (color === undefined) {
      const next =
        CATEGORICAL[slot % CATEGORICAL.length] ?? DEFAULT_SERIES_COLOR;
      slot += 1;
      return next;
    }
    return color.trim() === "" ? DEFAULT_SERIES_COLOR : color;
  });
};
