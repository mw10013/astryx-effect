// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `GridSpan`, ported from Astryx 0.7.19 `Grid/GridSpan.tsx`. The
 * style is copied from Astryx's file, which keeps it private.
 */

import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

// Copied from Astryx 0.7.19 `Grid/GridSpan.tsx`.
const baseStyles = stylex.create({
  span: {
    minWidth: 0,
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    height: "100%",
  },
});

export interface GridSpanProps {
  /** The columns the item spans, or `full` for the whole row. */
  readonly columns?: number | "full" | undefined;
  /** The rows the item spans. */
  readonly rows?: number | undefined;
  /** StyleX styles merged after the span's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const GridSpanOmittedProps = {
  children: sharedOmissions.children,
  className: sharedOmissions.className,
  style: sharedOmissions.style,
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

/**
 * A `Grid` item that spans several columns or rows. Returns the `div`'s
 * builder, so the caller chains `.children(...)`.
 */
export const GridSpan = <M>(
  h: Html.H<M>,
  props: GridSpanProps = {},
): ElementOf<M, "div"> => {
  const { columns, rows } = props;
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "grid-span", {}),
    [baseStyles.span, props.xstyle],
    {
      gridColumn:
        columns === undefined
          ? undefined
          : columns === "full"
            ? "1 / -1"
            : `span ${String(columns)}`,
      gridRow: rows === undefined ? undefined : `span ${String(rows)}`,
    },
  );
};
