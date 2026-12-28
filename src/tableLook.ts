/**
 * How a table, its rows and its cells look, for `Table` and `ComposedTable`.
 * Copied from Astryx 0.7.35 `Table/BaseTable.tsx`, `TableRow.tsx`,
 * `TableCell.tsx` and `TableHeaderCell.tsx`.
 */

import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import type * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import {
  elementOf,
  type ElementOf,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { scrollEdgeFade, scrollEdgeFadeOff } from "./scrollEdgeFade.ts";
import { tableRowMarker } from "./tableRowMarker.stylex.ts";
import {
  cellDensityStyles,
  containerEdgeStyles,
  dividerColumnStyles,
  dividerRowStyles,
  headerDensityStyles,
  headerOverflowStyles,
  headerStyles,
  overflowStyles,
  rowStyles,
  scrollWrapperStyles,
  SELECTED_WASH,
  tableStyles,
  uncountedRowStyles,
  verticalAlignStyles,
  viewportStyles,
  wrapStyles,
} from "./tableStyles.ts";

export type TableDensity = "compact" | "balanced" | "spacious";
export type TableDividers = "rows" | "columns" | "grid" | "none";
export type TableVerticalAlign = "middle" | "top" | "bottom";
export type TableTextOverflow = "wrap" | "truncate";
/** The props of a table's look, which `ComposedTable` takes too. */
export interface TableLookProps {
  /** Names the table under its parent; two tables there each need one. */
  readonly key?: string | undefined;
  /** The cells' padding; `balanced` by default. */
  readonly density?: TableDensity | undefined;
  /** Lines between rows, columns, both or none; `rows` by default. */
  readonly dividers?: TableDividers | undefined;
  /** A background wash on every second body row. */
  readonly isStriped?: boolean | undefined;
  /** A background on the body row under a pointer. */
  readonly hasHover?: boolean | undefined;
  /** The body cells' vertical alignment; `middle` by default. */
  readonly verticalAlign?: TableVerticalAlign | undefined;
  /** Long cell text wraps, or is cut to one line; `wrap` by default. */
  readonly textOverflow?: TableTextOverflow | undefined;
  /** Names the table and its scroll region. */
  readonly "aria-label"?: string | undefined;
  /** Names the table and its scroll region by another element's id. */
  readonly "aria-labelledby"?: string | undefined;
  /** StyleX styles merged after the `<table>`'s own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const lookOf = (props: TableLookProps) => {
  const dividers = props.dividers ?? "rows";
  return {
    density: props.density ?? "balanced",
    hasRowDividers: dividers === "rows" || dividers === "grid",
    hasColumnDividers: dividers === "columns" || dividers === "grid",
    isStriped: props.isStriped === true,
    hasHover: props.hasHover === true,
    verticalAlign: props.verticalAlign ?? "middle",
    truncates: props.textOverflow === "truncate",
  } as const;
};
export type Look = ReturnType<typeof lookOf>;

export const drawRow = <M>(
  h: Html.H<M>,
  look: Look,
  options: {
    /** The row's place among the body rows, when the table knows it. */
    readonly parity?: "odd" | "even" | undefined;
    readonly isBody?: boolean | undefined;
    readonly isWashed?: boolean | undefined;
    readonly isSelected?: boolean | undefined;
    readonly hasOpenPanel?: boolean | undefined;
    readonly xstyle?: stylex.StyleXArray<unknown>;
  } = {},
): ElementOf<M, "tr"> => {
  const { parity, isBody = false } = options;
  const { isStriped, hasHover } = look;
  const stripes = parity === undefined ? uncountedRowStyles : rowStyles;
  const isStripe = isStriped && parity !== "odd";
  return withStyleX(
    withThemeProps(elementOf(h, "tr"), "table-row", {
      parity,
      striped: isStriped && isBody ? "striped" : undefined,
      selected: options.isSelected === true ? "selected" : undefined,
    }),
    [
      tableRowMarker,
      rowStyles.openRowDivider,
      isBody &&
        (isStripe
          ? hasHover
            ? stripes.stripedHover
            : stripes.striped
          : hasHover && rowStyles.hover),
      options.xstyle,
    ],
    {
      ...(options.isWashed === true
        ? {
            backgroundColor: SELECTED_WASH,
            "--table-row-overlay": SELECTED_WASH,
          }
        : {}),
      ...(options.hasOpenPanel === true
        ? { "--_table-open-row-divider-width": "0px" }
        : {}),
    },
  );
};

export const cellStyles = (look: Look): stylex.StyleXArray<unknown> => [
  cellDensityStyles[look.density],
  look.truncates ? overflowStyles.cell : wrapStyles.cell,
  containerEdgeStyles[look.density],
  verticalAlignStyles[look.verticalAlign],
  look.hasRowDividers && dividerRowStyles.cell,
  look.hasColumnDividers && dividerColumnStyles.cell,
];

export const headerCellStyles = (look: Look): stylex.StyleXArray<unknown> => [
  headerStyles.cell,
  headerDensityStyles[look.density],
  headerStyles.divider,
  look.truncates ? overflowStyles.cell : headerOverflowStyles.cell,
  containerEdgeStyles[look.density],
  look.hasColumnDividers && dividerColumnStyles.cell,
];

/** The scroll region around a table, before its `viewport` part. */
export const scrollRegion = <M>(
  h: Html.H<M>,
  props: TableLookProps,
  options: {
    readonly fits: boolean;
    readonly isWindowed: boolean;
    readonly pinsStart: boolean;
    readonly pinsEnd: boolean;
  },
) => {
  const labelledBy = props["aria-labelledby"];
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "table-scroll-wrapper", {}),
    [
      scrollWrapperStyles.base,
      options.fits && !options.isWindowed && viewportStyles.fits,
      scrollWrapperStyles.containerBleed,
      options.isWindowed && viewportStyles.windowed,
      focusOutlineStyles.focusVisible,
      scrollWrapperStyles.focusRingInset,
      scrollEdgeFade,
      options.pinsStart && scrollEdgeFadeOff.start,
      options.pinsEnd && scrollEdgeFadeOff.end,
      viewportStyles.stickyShadows,
    ],
    { overscrollBehaviorX: "auto" },
  )
    .attr("role", "group")
    .attr(
      "aria-label",
      labelledBy === undefined ? (props["aria-label"] ?? "Table") : undefined,
    )
    .attr("aria-labelledby", labelledBy)
    .attr("data-container-corner", "")
    .attr("data-scroll-axis", options.isWindowed ? "both" : "inline");
};

export const tableElement = <M>(
  h: Html.H<M>,
  props: TableLookProps,
  /** The columns' own; without it, they are as wide as their content. */
  minWidth: string | undefined,
) =>
  withStyleX(
    withThemeProps(elementOf(h, "table"), "table", {}),
    [
      tableStyles.table,
      minWidth === undefined && tableStyles.autoLayout,
      tableStyles.base,
      props.xstyle,
    ],
    { minWidth },
  )
    .attr("aria-label", props["aria-label"])
    .attr("aria-labelledby", props["aria-labelledby"]);
