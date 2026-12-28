// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Grid`, ported from Astryx 0.7.35 `Grid/Grid.tsx`. The styles are
 * copied from Astryx's file, which keeps them private. The column template,
 * the row height and the sizes are inline styles, where Astryx sets the first
 * two through dynamic StyleX styles.
 */

import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import {
  cssSize,
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type GridAlignment = "start" | "center" | "end" | "stretch";

/**
 * A fixed count of equal columns, or as many columns of at least `minWidth`
 * pixels as fit, at most `max`. `repeat: "fill"`, the default, keeps empty
 * tracks; `"fit"` lets the items stretch over them.
 */
export type GridColumns =
  | number
  | {
      readonly minWidth: number;
      readonly max?: number | undefined;
      readonly repeat?: "fill" | "fit" | undefined;
    };

// Copied from Astryx 0.7.35 `Grid/Grid.tsx`.
const baseStyles = stylex.create({
  grid: {
    display: "grid",
  },
});

// Copied from Astryx 0.7.35 `Grid/Grid.tsx`.
const alignStyles = stylex.create({
  start: { alignItems: "start" },
  center: { alignItems: "center" },
  end: { alignItems: "end" },
  stretch: { alignItems: "stretch" },
});

// Copied from Astryx 0.7.35 `Grid/Grid.tsx`. Classes, not inline declarations,
// so `xstyle` can override them, also inside a media query.
const dynamicStyles = stylex.create({
  templateColumns: (value: string) => ({
    gridTemplateColumns: value,
  }),
  autoRows: (value: number) => ({
    gridAutoRows: `${String(value)}px`,
  }),
});

// Copied from Astryx 0.7.35 `Grid/Grid.tsx`.
const justifyStyles = stylex.create({
  start: { justifyItems: "start" },
  center: { justifyItems: "center" },
  end: { justifyItems: "end" },
  stretch: { justifyItems: "stretch" },
});

// Copied from Astryx 0.7.35 `Grid/Grid.tsx`.
const gapStyles = stylex.create({
  0: { gap: spacingVars["--spacing-0"] },
  0.5: { gap: spacingVars["--spacing-0-5"] },
  1: { gap: spacingVars["--spacing-1"] },
  1.5: { gap: spacingVars["--spacing-1-5"] },
  2: { gap: spacingVars["--spacing-2"] },
  3: { gap: spacingVars["--spacing-3"] },
  4: { gap: spacingVars["--spacing-4"] },
  5: { gap: spacingVars["--spacing-5"] },
  6: { gap: spacingVars["--spacing-6"] },
  8: { gap: spacingVars["--spacing-8"] },
  10: { gap: spacingVars["--spacing-10"] },
});

// Copied from Astryx 0.7.35 `Grid/Grid.tsx`.
const rowGapStyles = stylex.create({
  0: { rowGap: spacingVars["--spacing-0"] },
  0.5: { rowGap: spacingVars["--spacing-0-5"] },
  1: { rowGap: spacingVars["--spacing-1"] },
  1.5: { rowGap: spacingVars["--spacing-1-5"] },
  2: { rowGap: spacingVars["--spacing-2"] },
  3: { rowGap: spacingVars["--spacing-3"] },
  4: { rowGap: spacingVars["--spacing-4"] },
  5: { rowGap: spacingVars["--spacing-5"] },
  6: { rowGap: spacingVars["--spacing-6"] },
  8: { rowGap: spacingVars["--spacing-8"] },
  10: { rowGap: spacingVars["--spacing-10"] },
});

// Copied from Astryx 0.7.35 `Grid/Grid.tsx`.
const columnGapStyles = stylex.create({
  0: { columnGap: spacingVars["--spacing-0"] },
  0.5: { columnGap: spacingVars["--spacing-0-5"] },
  1: { columnGap: spacingVars["--spacing-1"] },
  1.5: { columnGap: spacingVars["--spacing-1-5"] },
  2: { columnGap: spacingVars["--spacing-2"] },
  3: { columnGap: spacingVars["--spacing-3"] },
  4: { columnGap: spacingVars["--spacing-4"] },
  5: { columnGap: spacingVars["--spacing-5"] },
  6: { columnGap: spacingVars["--spacing-6"] },
  8: { columnGap: spacingVars["--spacing-8"] },
  10: { columnGap: spacingVars["--spacing-10"] },
});

// Copied from Astryx 0.7.35 `Grid/Grid.tsx`.
const SPACING_VAR_NAMES: Record<SpacingStep, string> = {
  0: "--spacing-0",
  0.5: "--spacing-0-5",
  1: "--spacing-1",
  1.5: "--spacing-1-5",
  2: "--spacing-2",
  3: "--spacing-3",
  4: "--spacing-4",
  5: "--spacing-5",
  6: "--spacing-6",
  8: "--spacing-8",
  10: "--spacing-10",
};

export interface GridProps {
  /** One column by default. */
  readonly columns?: GridColumns | undefined;
  /** A number is pixels; a string is any CSS length. */
  readonly width?: SizeValue | undefined;
  readonly height?: SizeValue | undefined;
  readonly maxWidth?: SizeValue | undefined;
  readonly minHeight?: SizeValue | undefined;
  /** Spacing between items, a step of the spacing scale. */
  readonly gap?: SpacingStep | undefined;
  /** Overrides `gap` between rows. */
  readonly rowGap?: SpacingStep | undefined;
  /** Overrides `gap` between columns. */
  readonly columnGap?: SpacingStep | undefined;
  /** The height of each implicit row, in pixels. */
  readonly rowHeight?: number | undefined;
  /** The items' block alignment (`align-items`). */
  readonly align?: GridAlignment | undefined;
  /** The items' inline alignment (`justify-items`). */
  readonly justify?: GridAlignment | undefined;
  /** StyleX styles merged after the grid's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const GridOmittedProps = {
  children: sharedOmissions.children,
} satisfies OmittedProps;

/** Astryx's `grid-template-columns` for `columns`. */
const templateColumns = (
  columns: GridColumns | undefined,
  gap: SpacingStep | undefined,
): string => {
  if (typeof columns === "number") {
    return columns > 0 ? `repeat(${String(columns)}, 1fr)` : "1fr";
  }
  if (columns === undefined) return "1fr";
  const repeat = columns.repeat === "fit" ? "auto-fit" : "auto-fill";
  const minWidth = `${String(columns.minWidth)}px`;
  const max = columns.max ?? 0;
  if (max <= 0) return `repeat(${repeat}, minmax(min(100%, ${minWidth}), 1fr))`;
  // Each track is at least 1/max of the row, so no more than `max` fit.
  const perColumn =
    gap === undefined
      ? `calc(100% / ${String(max)})`
      : `calc((100% - ${String(max - 1)} * var(${SPACING_VAR_NAMES[gap]})) / ${String(max)})`;
  return `repeat(${repeat}, minmax(min(100%, max(${minWidth}, ${perColumn})), 1fr))`;
};

/**
 * Lays its children out in equal columns. Returns the `div`'s builder, so the
 * caller chains `.children(...)`.
 */
export const Grid = <M>(
  h: Html.H<M>,
  props: GridProps = {},
): ElementOf<M, "div"> => {
  const { columns, gap, align, justify } = props;
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "grid", {
      columns: typeof columns === "number" ? columns : undefined,
      gap,
      align,
      justify,
    }),
    [
      baseStyles.grid,
      dynamicStyles.templateColumns(
        templateColumns(columns, props.columnGap ?? gap),
      ),
      props.rowHeight !== undefined && dynamicStyles.autoRows(props.rowHeight),
      gap !== undefined && gapStyles[gap],
      props.rowGap !== undefined && rowGapStyles[props.rowGap],
      props.columnGap !== undefined && columnGapStyles[props.columnGap],
      align !== undefined && alignStyles[align],
      justify !== undefined && justifyStyles[justify],
      props.xstyle,
    ],
    {
      width: cssSize(props.width),
      height: cssSize(props.height),
      maxWidth: cssSize(props.maxWidth),
      minHeight: cssSize(props.minHeight),
    },
  );
};
