// Copyright (c) Meta Platforms, Inc. and affiliates.

/** The styles `Table` copies from Astryx 0.7.35, which keeps them private. */

import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  focusVars,
  fontWeightVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

import { reducedMotionTransform } from "./reducedMotion.stylex.ts";
import { gridRowMarker, tableRowMarker } from "./tableRowMarker.stylex.ts";

// Copied from Astryx 0.7.35 `Table/Table.tsx`.
export const scrollWrapperStyles = stylex.create({
  base: {
    "--_table-pin-inset": "initial",
    overflowX: "auto",
    WebkitOverflowScrolling: "touch",
  },
  containerBleed: {
    marginInlineStart: "calc(-1 * var(--container-padding-inline-start, 0px))",
    marginInlineEnd: "calc(-1 * var(--container-padding-inline-end, 0px))",
    width:
      "calc(100% + var(--container-padding-inline-start, 0px) + var(--container-padding-inline-end, 0px))",
    marginTop: {
      default: null,
      ":first-child": "calc(-1 * var(--_container-bleed-block-start, 0px))",
    },
    marginBottom: {
      default: null,
      ":last-child": "calc(-1 * var(--_container-bleed-block-end, 0px))",
    },
    borderStartStartRadius: {
      default: "0px",
      ":first-child": "var(--container-corner-start-start, 0px)",
    },
    borderStartEndRadius: {
      default: "0px",
      ":first-child": "var(--container-corner-start-end, 0px)",
    },
    borderEndStartRadius: {
      default: "0px",
      ":last-child": "var(--container-corner-end-start, 0px)",
    },
    borderEndEndRadius: {
      default: "0px",
      ":last-child": "var(--container-corner-end-end, 0px)",
    },
  },
  focusRingInset: {
    outlineOffset: {
      default: null,
      ":focus-visible": `calc(-1 * (${focusVars["--focus-outline-width"]} + ${borderVars["--border-width"]}))`,
    },
  },
});

// Copied from Astryx 0.7.35 `Table/BaseTable.tsx` and `Table/Table.tsx`.
export const tableStyles = stylex.create({
  table: {
    width: "100%",
    borderCollapse: "collapse",
    borderSpacing: "0",
    tableLayout: "fixed",
    "--_table-cell-word-break": "break-word",
    "--_table-header-white-space": "normal",
  },
  autoLayout: {
    tableLayout: "auto",
    wordBreak: "normal",
    "--_table-cell-word-break": "normal",
    "--_table-header-white-space": "nowrap",
  },
  base: {
    fontFamily: "inherit",
    color: colorVars["--color-text-primary"],
  },
});

// Copied from Astryx 0.7.35 `Table/table.stylex.ts`.
export const overflowStyles = stylex.create({
  cell: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    maxWidth: "0",
  },
});

export const wrapStyles = stylex.create({
  cell: {
    overflow: "hidden",
    overflowWrap: "break-word",
    wordBreak: "var(--_table-cell-word-break, normal)",
  },
});

export const headerOverflowStyles = stylex.create({
  cell: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "var(--_table-header-white-space, normal)",
    overflowWrap: "break-word",
    wordBreak: "var(--_table-cell-word-break, normal)",
  },
});

export const cutHeadingStyles = stylex.create({
  label: {
    display: "block",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});

export const containerEdgeStyles = stylex.create({
  compact: {
    paddingInlineStart: {
      default: null,
      ":first-child": `max(var(--container-padding-inline-start, ${spacingVars["--spacing-2"]}), ${spacingVars["--spacing-2"]})`,
    },
    "--_table-edge-inline-end": {
      default: "initial",
      ":last-child": `max(var(--container-padding-inline-end, ${spacingVars["--spacing-2"]}), ${spacingVars["--spacing-2"]})`,
    },
    paddingInlineEnd: {
      default: null,
      ":last-child": "var(--_table-edge-inline-end)",
    },
  },
  balanced: {
    paddingInlineStart: {
      default: null,
      ":first-child": `max(var(--container-padding-inline-start, ${spacingVars["--spacing-3"]}), ${spacingVars["--spacing-2"]})`,
    },
    "--_table-edge-inline-end": {
      default: "initial",
      ":last-child": `max(var(--container-padding-inline-end, ${spacingVars["--spacing-3"]}), ${spacingVars["--spacing-2"]})`,
    },
    paddingInlineEnd: {
      default: null,
      ":last-child": "var(--_table-edge-inline-end)",
    },
  },
  spacious: {
    paddingInlineStart: {
      default: null,
      ":first-child": `max(var(--container-padding-inline-start, ${spacingVars["--spacing-4"]}), ${spacingVars["--spacing-2"]})`,
    },
    "--_table-edge-inline-end": {
      default: "initial",
      ":last-child": `max(var(--container-padding-inline-end, ${spacingVars["--spacing-4"]}), ${spacingVars["--spacing-2"]})`,
    },
    paddingInlineEnd: {
      default: null,
      ":last-child": "var(--_table-edge-inline-end)",
    },
  },
});

// Copied from Astryx 0.7.35 `Table/TableHeaderCell.tsx`.
export const headerDensityStyles = stylex.create({
  compact: {
    paddingBlock: spacingVars["--spacing-1"],
    "--_table-header-inline": spacingVars["--spacing-2"],
    paddingInline: "var(--_table-header-inline)",
    "--_table-header-end-room":
      "var(--_table-edge-inline-end, var(--_table-header-inline))",
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    boxSizing: "border-box",
  },
  balanced: {
    paddingBlock: spacingVars["--spacing-2"],
    "--_table-header-inline": spacingVars["--spacing-3"],
    paddingInline: "var(--_table-header-inline)",
    "--_table-header-end-room":
      "var(--_table-edge-inline-end, var(--_table-header-inline))",
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    boxSizing: "border-box",
  },
  spacious: {
    paddingBlock: spacingVars["--spacing-3"],
    "--_table-header-inline": spacingVars["--spacing-4"],
    paddingInline: "var(--_table-header-inline)",
    "--_table-header-end-room":
      "var(--_table-edge-inline-end, var(--_table-header-inline))",
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    boxSizing: "border-box",
  },
});

export const headerStyles = stylex.create({
  cell: {
    fontWeight: fontWeightVars["--font-weight-semibold"],
    color: colorVars["--color-text-secondary"],
    textAlign: "start",
  },
  divider: {
    "--_table-row-divider-width": borderVars["--border-width"],
    borderBottomWidth: borderVars["--border-width"],
    borderBottomStyle: "solid",
    borderBottomColor: colorVars["--color-border"],
  },
});

// Copied from Astryx 0.7.35 `Table/TableCell.tsx`.
export const cellDensityStyles = stylex.create({
  compact: {
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-2"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    boxSizing: "border-box",
  },
  balanced: {
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-3"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    boxSizing: "border-box",
  },
  spacious: {
    paddingBlock: spacingVars["--spacing-3"],
    paddingInline: spacingVars["--spacing-4"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    boxSizing: "border-box",
  },
});

export const dividerRowStyles = stylex.create({
  cell: {
    "--_table-row-divider-width": {
      default: `var(--_table-open-row-divider-width, ${borderVars["--border-width"]})`,
      [stylex.when.ancestor(":last-child", tableRowMarker)]: "0px",
    },
    borderBottomWidth: {
      default: `var(--_table-open-row-divider-width, ${borderVars["--border-width"]})`,
      [stylex.when.ancestor(
        ':last-child:not([data-table-final-row="false"])',
        tableRowMarker,
      )]: "0",
      [stylex.when.ancestor('[data-table-final-row="true"]', tableRowMarker)]:
        "0",
    },
    borderBottomStyle: "solid",
    borderBottomColor: colorVars["--color-border"],
  },
});

// The same in `TableCell.tsx` and `TableHeaderCell.tsx`.
export const dividerColumnStyles = stylex.create({
  cell: {
    borderInlineEndWidth: {
      default: borderVars["--border-width"],
      ":last-child": "0",
    },
    borderInlineEndStyle: "solid",
    borderInlineEndColor: colorVars["--color-border"],
  },
});

// Copied from Astryx 0.7.35 `Table/plugins/sortable/useTableSortable.tsx`.
export const sortStyles = stylex.create({
  cell: {
    overflow: "visible",
  },
  row: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    width: "max-content",
    minWidth: "100%",
    maxWidth: "calc(100% + var(--_table-header-end-room, 0px))",
    textAlign: "inherit",
  },
  label: {
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  rowAlignCenter: {
    justifyContent: "center",
  },
  rowAlignEnd: {
    justifyContent: "flex-end",
  },
  button: {
    marginInlineStart: `calc(${focusVars["--focus-outline-width"]} + ${focusVars["--focus-outline-offset"]})`,
    zIndex: 1,
  },
  buttonUnsorted: {
    opacity: {
      default: 0.35,
      ":is(th:hover *)": { default: null, "@media (hover: hover)": 1 },
      ":focus-visible": 1,
    },
  },
  rank: {
    flexShrink: 0,
    fontSize: 10,
    lineHeight: "1",
    color: colorVars["--color-text-accent"],
  },
});

// Copied from Astryx 0.7.35 `Table/tableHeaderControl.stylex.ts`.
export const headerControlStyles = stylex.create({
  tiny: {
    height: "1.25rem",
    flexShrink: 0,
  },
});

export const headerEndStyles = stylex.create({
  end: {
    display: "inline-flex",
    flexShrink: 0,
  },
});

// Copied from Astryx 0.7.35 `Table/BaseTable.tsx`.
export const labelRowStyles = stylex.create({
  row: {
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    minWidth: 0,
    maxWidth: "calc(100% + var(--_table-header-end-room, 0px))",
  },
  label: {
    "--_table-header-end-room": "0px",
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
});

// Copied from Astryx 0.7.35 `ContextMenu/ContextMenu.tsx` and
// `Table/TableHeaderCell.tsx`: the block a heading's context menu opens from,
// unpositioned inside a table.
export const menuTriggerStyles = stylex.create({
  trigger: {
    position: "static",
    WebkitTouchCallout: "none",
    WebkitUserSelect: "none",
    userSelect: "none",
  },
  /** A long press opens the menu there; a mouse still selects text. */
  rows: {
    userSelect: { default: null, "@media (hover: none)": "none" },
    outline: "none",
  },
});

// Copied from Astryx 0.7.35 `Table/plugins/filtering/useTableFiltering.tsx`.
export const filterStyles = stylex.create({
  afterPopover: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    position: "relative",
    zIndex: 1,
  },
  headerCellUnclipped: {
    overflow: "visible",
  },
  afterInline: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-1"],
    marginTop: spacingVars["--spacing-1"],
    minWidth: 0,
  },
  placeholder: {
    height: "32px",
  },
  placeholderCompact: {
    height: "28px",
  },
  triggerInactive: {
    opacity: {
      default: 0.35,
      ":is(th:hover *)": { default: null, "@media (hover: hover)": 1 },
      ":focus-visible": 1,
    },
  },
  popoverContent: {
    width: "240px",
  },
  popoverActions: {
    display: "flex",
    gap: spacingVars["--spacing-2"],
    marginTop: spacingVars["--spacing-2"],
  },
  popoverActionsSpacer: {
    flex: 1,
  },
});

// Copied from Astryx 0.7.35 `Table/plugins/selection/useTableSelection.tsx`.
export const selectionStyles = stylex.create({
  center: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
});

// Copied from Astryx 0.7.35 `Table/rowPaint.ts`.
export const SELECTED_WASH = colorVars["--color-accent-muted"];

export const verticalAlignStyles = stylex.create({
  middle: { verticalAlign: "middle" },
  top: { verticalAlign: "top" },
  bottom: { verticalAlign: "bottom" },
});

// Copied from Astryx 0.7.35 `Table/TableRow.tsx`.
const ROW_HOVER = ':hover:where(:not(:disabled,[aria-disabled="true"]))';

export const rowStyles = stylex.create({
  openRowDivider: {
    "--_table-open-row-divider-width": "initial",
  },
  striped: {
    backgroundColor: {
      default: colorVars["--color-background-muted"],
    },
    "--table-row-overlay": {
      default: colorVars["--color-background-muted"],
    },
  },
  hover: {
    backgroundColor: {
      default: null,
      [ROW_HOVER]: {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    "--table-row-overlay": {
      default: null,
      [ROW_HOVER]: {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    transitionProperty: "background-color",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  stripedHover: {
    backgroundColor: {
      default: colorVars["--color-background-muted"],
      [ROW_HOVER]: {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    "--table-row-overlay": {
      default: colorVars["--color-background-muted"],
      [ROW_HOVER]: {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    transitionProperty: "background-color",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
});

const EVEN_ROW = ":nth-child(even of :not([data-expansion-panel]))";

export const uncountedRowStyles = stylex.create({
  striped: {
    backgroundColor: {
      default: null,
      [EVEN_ROW]: colorVars["--color-background-muted"],
    },
    "--table-row-overlay": {
      default: null,
      [EVEN_ROW]: colorVars["--color-background-muted"],
    },
  },
  stripedHover: {
    backgroundColor: {
      default: null,
      [EVEN_ROW]: colorVars["--color-background-muted"],
      [ROW_HOVER]: {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    "--table-row-overlay": {
      default: null,
      [EVEN_ROW]: colorVars["--color-background-muted"],
      [ROW_HOVER]: {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    transitionProperty: "background-color",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
});

// Copied from Astryx 0.7.35 `Table/plugins/groupedRows/useTableGroupedRows.tsx`.
export const groupStyles = stylex.create({
  headerRow: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    userSelect: "none",
    backgroundColor: colorVars["--color-background-muted"],
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    borderBottomColor: colorVars["--color-border"],
  },
  headerCell: {
    paddingBlock: spacingVars["--spacing-2"],
    paddingInlineStart: 0,
    paddingInlineEnd: spacingVars["--spacing-3"],
  },
  headerInner: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    paddingInlineStart: spacingVars["--spacing-1"],
  },
  headerInnerPinned: {
    insetInlineStart: "var(--_table-pin-inset, 0)",
    position: "sticky",
    width: "fit-content",
  },
  customHeaderChevronPinned: {
    insetInlineStart: `var(--_table-pin-inset, ${spacingVars["--spacing-1"]})`,
    position: "sticky",
    zIndex: 1,
  },
  chevron: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: "0",
    padding: 0,
    margin: 0,
    backgroundColor: "transparent",
    borderWidth: 0,
    borderStyle: "none",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    color: {
      default: colorVars["--color-icon-secondary"],
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": colorVars["--color-icon-primary"],
      },
    },
  },
  chevronFocusInset: {
    outlineOffset: {
      default: null,
      ":focus-visible": `calc(-1 * ${focusVars["--focus-outline-width"]})`,
    },
  },
  chevronIcon: {
    transitionProperty: "transform",
    transitionDuration: {
      default: `calc(150ms * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
  },
  chevronIconCollapsed: {
    transform: {
      default: "rotate(0deg)",
      ':is([dir="rtl"] *)': "scaleX(-1) rotate(0deg)",
    },
  },
  chevronIconExpanded: {
    transform: {
      default: "rotate(90deg)",
      ':is([dir="rtl"] *)': "scaleX(-1) rotate(90deg)",
    },
  },
  label: {
    fontWeight: fontWeightVars["--font-weight-semibold"],
    color: colorVars["--color-text-primary"],
  },
  count: {
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-secondary"],
  },
});

// Copied from Astryx 0.7.35 `Table/plugins/tree/useTableTreeData.tsx`.
export const treeStyles = stylex.create({
  cell: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
  },
  indent: (paddingInlineStart: string) => ({
    paddingInlineStart,
  }),
  expanderFocusInset: {
    outlineOffset: {
      default: null,
      ":focus-visible": `calc(-1 * ${focusVars["--focus-outline-width"]})`,
    },
  },
  expanderButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "24px",
    height: "24px",
    backgroundColor: "transparent",
    borderWidth: 0,
    borderStyle: "none",
    borderRadius: radiusVars["--radius-inner"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    color: {
      default: colorVars["--color-icon-secondary"],
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": colorVars["--color-icon-primary"],
      },
    },
    transitionProperty: "color, background-color",
    transitionDuration: "150ms",
    padding: 0,
    flexShrink: "0",
    backgroundImage: {
      default: null,
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": `linear-gradient(${colorVars["--color-overlay-hover"]}, ${colorVars["--color-overlay-hover"]})`,
      },
    },
  },
  chevronIcon: {
    transitionProperty: "transform",
    transitionDuration: {
      default: `calc(150ms * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
  },
  chevronIconCollapsed: {
    transform: {
      default: "rotate(0deg)",
      ':is([dir="rtl"] *)': "scaleX(-1) rotate(0deg)",
    },
  },
  chevronIconExpanded: {
    transform: {
      default: "rotate(90deg)",
      ':is([dir="rtl"] *)': "scaleX(-1) rotate(90deg)",
    },
  },
  leafSpacer: {
    display: "inline-block",
    width: "24px",
    height: "24px",
    flexShrink: "0",
  },
  headerCell: {
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    minWidth: 0,
  },
  clickableRow: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
  },
});

/** Astryx's expansion column, in pixels so a panel's inset lines up with it. */
export const EXPANSION_COLUMN_WIDTH = 40;
const EXPANSION_COLUMN = `${String(EXPANSION_COLUMN_WIDTH)}px`;
const CHEVRON_SIZE = `min(${spacingVars["--spacing-6"]}, ${EXPANSION_COLUMN})`;

// Copied from Astryx 0.7.35 `Table/plugins/rowExpansion/useTableRowExpansion.tsx`.
export const expansionStyles = stylex.create({
  chevronButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: CHEVRON_SIZE,
    height: CHEVRON_SIZE,
    backgroundColor: "transparent",
    borderWidth: 0,
    borderStyle: "none",
    borderRadius: radiusVars["--radius-inner"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    color: {
      default: colorVars["--color-icon-secondary"],
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": colorVars["--color-icon-primary"],
      },
    },
    transitionProperty: "color",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    padding: 0,
    backgroundImage: {
      default: null,
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": `linear-gradient(${colorVars["--color-overlay-hover"]}, ${colorVars["--color-overlay-hover"]})`,
      },
    },
  },
  glyphBox: {
    display: "inline-block",
    flexShrink: 0,
  },
  glyphCenter: {
    float: "inline-start",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "100%",
  },
  chevron: {
    transitionProperty: "transform",
    transitionDuration: {
      default: `calc(${durationVars["--duration-fast"]} * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  chevronExpanded: {
    transform: {
      default: "rotate(90deg)",
      ':is([dir="rtl"] *)': "scaleX(-1) rotate(90deg)",
    },
  },
  chevronCollapsed: {
    transform: {
      default: "none",
      ':is([dir="rtl"] *)': "scaleX(-1) rotate(0deg)",
    },
  },
  mutedPanel: {
    backgroundColor: colorVars["--color-background-muted"],
  },
  expandedCell: {
    paddingBlock: spacingVars["--spacing-4"],
    paddingInlineEnd: spacingVars["--spacing-5"],
  },
  clickableRow: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
  },
});

/** The padding is inside the panel, so that it closes to no height. */
export const panelMotionStyles = stylex.create({
  cell: { paddingBlock: 0 },
  panel: {
    overflow: "hidden",
    height: {
      default: "var(--collapsible-panel-height)",
      ":is([data-starting-style],[data-ending-style])": 0,
    },
    opacity: {
      default: 1,
      ":is([data-starting-style],[data-ending-style])": 0,
    },
    transitionProperty: "height, opacity",
    transitionDuration: {
      default: `calc(${durationVars["--duration-fast"]} * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  content: { paddingBlock: spacingVars["--spacing-4"] },
});

// Copied from Astryx 0.7.35 `Table/plugins/rowExpansion/useTableRowExpansion.tsx`.
export const panelDividerStyles = stylex.create({
  panelCell: {
    "--_table-row-divider-width": {
      default: `var(--_table-panel-divider-width, ${borderVars["--border-width"]})`,
      [stylex.when.ancestor(":last-child", tableRowMarker)]: "0px",
    },
    borderBottomWidth: {
      default: `var(--_table-panel-divider-width, ${borderVars["--border-width"]})`,
      [stylex.when.ancestor(":last-child", tableRowMarker)]: "0",
    },
    borderBottomStyle: "var(--_table-panel-divider-style, solid)",
    borderBottomColor: `var(--_table-panel-divider-color, ${colorVars["--color-border"]})`,
  },
});

// Copied from Astryx 0.7.35 `Table/plugins/rowExpansion/useTableRowExpansion.tsx`.
export const panelIndentStyles = stylex.create({
  compact: {
    paddingInlineStart: `calc(${EXPANSION_COLUMN} + ${spacingVars["--spacing-2"]})`,
  },
  balanced: {
    paddingInlineStart: `calc(${EXPANSION_COLUMN} + ${spacingVars["--spacing-3"]})`,
  },
  spacious: {
    paddingInlineStart: `calc(${EXPANSION_COLUMN} + ${spacingVars["--spacing-4"]})`,
  },
});

// Copied from Astryx 0.7.35 `Table/plugins/rowExpansion/useTableRowExpansion.tsx`.
export const chevronHeaderCellStyles = stylex.create({
  cell: {
    paddingInlineStart: 0,
    paddingInlineEnd: 0,
  },
});

// Copied from Astryx 0.7.35 `Table/plugins/rowExpansion/useTableRowExpansion.tsx`.
export const chevronCellStyles = stylex.create({
  cell: {
    paddingInlineStart: 0,
  },
});

// Copied from Astryx 0.7.35 `Table/plugins/rowExpansion/useTableRowExpansion.tsx`.
export const chevronOffsetStyles = stylex.create({
  button: {
    marginInlineStart: `calc((${EXPANSION_COLUMN} - ${CHEVRON_SIZE}) / 2)`,
  },
});

// Copied from Astryx 0.7.35 `Table/plugins/rowIndex/useTableRowIndex.tsx`.
export const rowIndexStyles = stylex.create({
  index: {
    fontFamily: "var(--font-family-code)",
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontVariantNumeric: "tabular-nums",
    color: colorVars["--color-text-secondary"],
  },
});

// Copied from Astryx 0.7.35 `Table/plugins/rowStatus/useTableRowStatus.tsx`.
export const rowStatusStyles = stylex.create({
  wrap: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  customIcon: (color: string) => ({ color }),
  dot: (color: string) => ({
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    backgroundColor: color,
    flexShrink: 0,
  }),
});

const PINNED_BASE = `var(--table-sticky-background, ${colorVars["--color-background-card"]})`;
const DIVIDER_WIDTH = "var(--_table-row-divider-width, 0px)";

// Copied from Astryx 0.7.35 `Table/plugins/stickyColumns/useTableStickyColumns.tsx`.
// A collapsed border stays behind when its cell sticks, so `::before` draws
// the row's divider again.
export const stickyStyles = stylex.create({
  cell: {
    position: "sticky",
    backgroundColor: PINNED_BASE,
    backgroundClip: "padding-box",
    overflow: "visible",
    "::before": {
      content: '""',
      position: "absolute",
      inset: 0,
      zIndex: -1,
      pointerEvents: "none",
      backgroundColor: "var(--table-row-overlay, transparent)",
      marginBottom: `calc(-1 * ${DIVIDER_WIDTH})`,
      borderBottomWidth: DIVIDER_WIDTH,
      borderBottomStyle: "inherit",
      borderBottomColor: "inherit",
      backgroundImage: `linear-gradient(${PINNED_BASE}, ${PINNED_BASE})`,
      backgroundSize: `100% ${DIVIDER_WIDTH}`,
      backgroundPosition: "bottom",
      backgroundRepeat: "no-repeat",
      backgroundOrigin: "border-box",
      backgroundClip: "border-box",
      transitionProperty: "background-color",
      transitionDuration: {
        default: durationVars["--duration-fast"],
        "@media (prefers-reduced-motion: reduce)": "0s",
      },
      transitionTimingFunction: easeVars["--ease-standard"],
    },
  },
  headerCell: { zIndex: 3 },
  bodyCell: { zIndex: 1 },
  startEdge: {
    "::after": {
      content: '""',
      position: "absolute",
      top: 0,
      bottom: 0,
      insetInlineEnd: 0,
      width: "6px",
      transform: {
        default: "translateX(100%)",
        ':is([dir="rtl"] *)': "translateX(-100%)",
      },
      pointerEvents: "none",
      transitionProperty: "opacity",
      transitionDuration: "150ms",
      transitionTimingFunction: "ease",
      opacity: "var(--table-sticky-shadow-start, 0)",
      backgroundImage: {
        default: `linear-gradient(to right, ${colorVars["--color-shadow"]}, transparent)`,
        ':is([dir="rtl"] *)': `linear-gradient(to left, ${colorVars["--color-shadow"]}, transparent)`,
      },
    },
  },
  endEdge: {
    "::after": {
      content: '""',
      position: "absolute",
      top: 0,
      bottom: 0,
      insetInlineStart: 0,
      width: "6px",
      transform: {
        default: "translateX(-100%)",
        ':is([dir="rtl"] *)': "translateX(100%)",
      },
      pointerEvents: "none",
      transitionProperty: "opacity",
      transitionDuration: "150ms",
      transitionTimingFunction: "ease",
      opacity: "var(--table-sticky-shadow-end, 0)",
      backgroundImage: {
        default: `linear-gradient(to left, ${colorVars["--color-shadow"]}, transparent)`,
        ':is([dir="rtl"] *)': `linear-gradient(to right, ${colorVars["--color-shadow"]}, transparent)`,
      },
    },
  },
});

const RING_WIDTH = focusVars["--focus-outline-width"];
const RING_COLOR = focusVars["--focus-outline-color"];
const RING_START = "--_table-grid-ring-start";
const RING_BLOCK = `inset 0 ${RING_WIDTH} 0 0 ${RING_COLOR}, inset 0 calc(-1 * ${RING_WIDTH}) 0 0 ${RING_COLOR}`;
const RING_START_EDGE = `inset var(${RING_START}) 0 0 0 ${RING_COLOR}`;
const RING_END_EDGE = `inset calc(-1 * var(${RING_START})) 0 0 0 ${RING_COLOR}`;

// Copied from Astryx 0.7.35 `Table/plugins/accessibility/tableAccessibilityGrid.tsx`:
// a focused row's cells draw its ring, where neither a pinned cell nor the
// scroll region's edge covers it. Forced colors drop box shadows, so there
// the row draws an outline.
export const gridStyles = stylex.create({
  row: {
    outlineStyle: {
      default: null,
      ":focus-visible": "none",
      "@media (forced-colors: active)": {
        default: null,
        ":focus-visible": focusVars["--focus-outline-style"],
      },
    },
    outlineWidth: {
      default: null,
      "@media (forced-colors: active)": {
        default: null,
        ":focus-visible": RING_WIDTH,
      },
    },
    outlineOffset: {
      default: null,
      ":focus-visible": `calc(-1 * ${RING_WIDTH})`,
    },
    [RING_START]: {
      default: RING_WIDTH,
      ':is([dir="rtl"] *)': `calc(-1 * ${RING_WIDTH})`,
    },
  },
  cell: {
    boxShadow: {
      default: null,
      [stylex.when.ancestor(":focus-visible", gridRowMarker)]: {
        default: RING_BLOCK,
        ":first-child": `${RING_BLOCK}, ${RING_START_EDGE}`,
        ":last-child": `${RING_BLOCK}, ${RING_END_EDGE}`,
        ":only-child": `${RING_BLOCK}, ${RING_START_EDGE}, ${RING_END_EDGE}`,
      },
    },
  },
  pressable: {
    cursor: "pointer",
  },
});

export const viewportStyles = stylex.create({
  stickyShadows: {
    "--table-sticky-shadow-start": {
      default: "0",
      ":is([data-scrolled-from-start])": "1",
    },
    "--table-sticky-shadow-end": {
      default: "0",
      ":is([data-scrolled-from-end])": "1",
    },
  },
  // The page's scroll container takes over here, and its padding would push a
  // cell pinned to `0` out of place. Nothing scrolls sideways, so none is.
  fits: {
    "--_table-pin-inset": "auto",
    overflowX: "clip",
  },
  windowed: {
    "--_table-bleed-block-start": {
      default: "0px",
      ":first-child": "var(--_container-bleed-block-start, 0px)",
    },
    "--_table-bleed-block-end": {
      default: "0px",
      ":last-child": "var(--_container-bleed-block-end, 0px)",
    },
    height:
      "calc(100% + var(--_table-bleed-block-start) + var(--_table-bleed-block-end))",
    minHeight: 0,
    overflowY: "auto",
  },
});
