// Copyright (c) Meta Platforms, Inc. and affiliates.

/** The row number and row status columns of a `Table`. */

import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { Icon, type IconColor } from "./Icon.ts";
import type { IconName } from "./icons.ts";
import { elementOf, withStyleX } from "./internal.ts";
import { rowIndexStyles, rowStatusStyles } from "./tableStyles.ts";

/** A column of row numbers, Astryx's `useTableRowIndex` config. */
export interface TableRowIndex<M, R = never> {
  /** The column's heading; "#" by default. */
  readonly label?: View.Input<M, R> | undefined;
  /** The first item row's number; 1 by default. */
  readonly startFrom?: number | undefined;
  /** The column's width in pixels; 48 by default. */
  readonly width?: number | undefined;
}

export type TableRowStatusColor = keyof typeof NAMED_COLORS;

/** A row's mark: a status with its icon, or a dot or icon in a color. */
export type TableRowStatusMark =
  | {
      readonly status: "success" | "warning" | "error";
      readonly label: string;
    }
  | {
      /** One of `TableRowStatusColor`, or any CSS color. */
      readonly color: string;
      /** An icon in place of the dot. */
      readonly icon?: IconName | undefined;
      readonly label: string;
    };

/** A column that marks rows, Astryx's `useTableRowStatus` config. */
export interface TableRowStatus<T> {
  readonly getStatus: (item: T) => TableRowStatusMark | null | undefined;
  /** The column's width in pixels; 28 by default. */
  readonly width?: number | undefined;
}

// Copied from Astryx 0.7.35 `Table/plugins/rowStatus/useTableRowStatus.tsx`.
const NAMED_COLORS = {
  accent: "var(--color-icon-accent)",
  success: "var(--color-icon-green)",
  error: "var(--color-icon-red)",
  warning: "var(--color-icon-orange)",
  red: "var(--color-icon-red)",
  orange: "var(--color-icon-orange)",
  green: "var(--color-icon-green)",
  yellow: "var(--color-icon-yellow)",
  blue: "var(--color-icon-blue)",
  gray: "var(--color-icon-gray)",
} as const;

const ICON_COLORS: Readonly<Record<string, IconColor | undefined>> = {
  accent: "accent",
  success: "success",
  error: "error",
  warning: "warning",
  red: "red",
  orange: "warning",
  green: "green",
  yellow: "warning",
  blue: "blue",
  gray: "gray",
} satisfies Record<TableRowStatusColor, IconColor>;

export const rowNumber = <M>(h: Html.H<M>, number: number) =>
  withStyleX(elementOf(h, "span"), rowIndexStyles.index).children(
    String(number),
  );

export const rowStatusMark = <M>(h: Html.H<M>, mark: TableRowStatusMark) => {
  const icon = "status" in mark ? mark.status : mark.icon;
  const color = "status" in mark ? mark.status : mark.color;
  const iconColor = ICON_COLORS[color];
  return withStyleX(elementOf(h, "span"), [
    rowStatusStyles.wrap,
    iconColor === undefined && rowStatusStyles.customIcon(color),
  ])
    .attr("role", "img")
    .attr("aria-label", mark.label)
    .attr("title", mark.label)
    .children(
      icon === undefined
        ? withStyleX(
            elementOf(h, "span"),
            rowStatusStyles.dot(
              (NAMED_COLORS as Readonly<Record<string, string>>)[color] ??
                color,
            ),
          )
        : Icon(h, { icon, size: "xsm", color: iconColor ?? "inherit" }),
    );
};
