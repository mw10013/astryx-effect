// Copyright (c) Meta Platforms, Inc. and affiliates.

/** The buttons that open a `Table`'s groups, tree branches and panels. */

import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { Icon } from "./Icon.ts";
import { elementOf, withStyleX } from "./internal.ts";
import {
  chevronOffsetStyles,
  expansionStyles,
  groupStyles,
  treeStyles,
} from "./tableStyles.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

/** A row group: its key, its items, and whether it is collapsed. */
export interface TableGroup<T> {
  readonly key: string;
  readonly items: readonly T[];
  readonly isCollapsed: boolean;
}

/** Rows under collapsible headings, Astryx's `useTableGroupedRows` config. */
export interface TableGroupedRows<T, M, R = never> {
  /** The group of an item of `data`; a tree's rows follow their root's. */
  readonly groupBy: (item: T) => string;
  readonly collapsedGroups: readonly string[];
  /** The message a heading's press sends, from the next collapsed groups. */
  readonly onCollapsedGroupsChange: (groups: readonly string[]) => M;
  /** The heading after the chevron; the group and its count by default. */
  readonly renderGroupHeader?:
    | ((group: TableGroup<T>) => View.Input<M, R>)
    | undefined;
  /** The groups to put first; the rest follow as `data` first has them. */
  readonly groupOrder?: readonly string[] | undefined;
}

export type TableTreeIndent = "sm" | "md" | "lg";

/** Rows under rows, Astryx's `useTableTreeData` and `useTableTreeState`. */
export interface TableTree<T, M> {
  readonly expandedKeys: readonly string[];
  /** The message a toggle's press sends, from the next expanded keys. */
  readonly onExpandedKeysChange: (keys: readonly string[]) => M;
  /** The field that holds an item's child rows; `children` by default. */
  readonly childrenKey?: string | undefined;
  /** Gives an item a toggle before its children are loaded. */
  readonly getIsItemExpandable?: ((item: T) => boolean) | undefined;
  /** Names a row's toggle "Expand <label>"; "Expand row" without it. */
  readonly getRowLabel?: ((item: T) => string) | undefined;
  /** A toggle for every branch, before the tree column's heading. */
  readonly hasExpandAllControl?: boolean | undefined;
  /** How far a level sits in from the one above; `md` by default. */
  readonly indent?: TableTreeIndent | undefined;
  /** The column that holds the toggles; the first by default. */
  readonly treeColumnKey?: string | undefined;
  /** A click on the row, outside its controls, toggles it. */
  readonly hasRowClickExpansion?: boolean | undefined;
}

/** A detail panel under a row, Astryx's `useTableRowExpansion` config. */
export interface TableRowExpansion<T, M, R = never> {
  readonly expandedKeys: readonly string[];
  /** The message a toggle's press sends, from the next expanded keys. */
  readonly onExpandedKeysChange: (keys: readonly string[]) => M;
  readonly renderExpanded: (item: T) => View.Input<M, R>;
  /** `false` leaves a row without a panel. */
  readonly getIsItemExpandable?: ((item: T) => boolean) | undefined;
  /** Names a row's toggle "Expand <label>"; "Expand row" without it. */
  readonly getRowLabel?: ((item: T) => string) | undefined;
  /** The panel's fill; `transparent` by default. */
  readonly panelVariant?: "transparent" | "muted" | undefined;
  /** A click on the row, outside its controls, toggles its panel. */
  readonly hasRowClickExpansion?: boolean | undefined;
  /**
   * Panels grow and shrink as they open and close. Windowed rows do not
   * animate, because a closing panel is no longer one of the rows.
   */
  readonly isAnimated?: boolean | undefined;
  /** The toggle column's width in pixels; 40 by default. */
  readonly width?: number | undefined;
}

const INDENT_STEP = {
  sm: "var(--spacing-3)",
  md: "var(--spacing-4)",
  lg: "var(--spacing-6)",
} as const;

const toggleName = (isExpanded: boolean, label: string | undefined) => {
  const name = label?.trim();
  return `${isExpanded ? "Collapse" : "Expand"} ${name === undefined || name === "" ? "row" : name}`;
};

/** `keys` without `key`, or with it at the end. */
export const toggleKey = (
  keys: readonly string[],
  key: string,
): readonly string[] =>
  keys.includes(key) ? keys.filter((other) => other !== key) : [...keys, key];

export const groupHeading = <T, M, R>(
  h: Html.H<M>,
  group: TableGroup<T>,
  renderGroupHeader: TableGroupedRows<T, M, R>["renderGroupHeader"],
  onToggle: M,
) =>
  withStyleX(elementOf(h, "span"), [
    groupStyles.headerInner,
    renderGroupHeader === undefined && groupStyles.headerInnerPinned,
  ]).children(
    withStyleX(elementOf(h, "button"), [
      focusOutlineStyles.focusVisible,
      groupStyles.chevron,
      groupStyles.chevronFocusInset,
      renderGroupHeader !== undefined && groupStyles.customHeaderChevronPinned,
    ])
      .attr("type", "button")
      .attr(
        "aria-label",
        `${group.isCollapsed ? "Expand" : "Collapse"} group ${group.key}`,
      )
      .attr("aria-expanded", group.isCollapsed ? "false" : "true")
      .on("click", onToggle)
      .children(
        Icon(h, {
          icon: "chevronRight",
          size: "sm",
          xstyle: [
            groupStyles.chevronIcon,
            group.isCollapsed
              ? groupStyles.chevronIconCollapsed
              : groupStyles.chevronIconExpanded,
          ],
        }),
      ),
    renderGroupHeader === undefined
      ? withStyleX(elementOf(h, "span"), groupStyles.label).children(
          `${group.key} `,
          withStyleX(elementOf(h, "span"), groupStyles.count).children(
            `(${String(group.items.length)})`,
          ),
        )
      : renderGroupHeader(group),
  );

const treeToggle = <M>(
  h: Html.H<M>,
  options: {
    readonly isExpanded: boolean;
    readonly isCompact: boolean;
    readonly label: string;
    readonly onToggle: M;
  },
) =>
  withStyleX(elementOf(h, "button"), [
    focusOutlineStyles.focusVisible,
    treeStyles.expanderButton,
    options.isCompact && treeStyles.expanderFocusInset,
  ])
    .attr("type", "button")
    .attr("aria-label", options.label)
    .attr("aria-expanded", options.isExpanded ? "true" : "false")
    .on("click", options.onToggle)
    .children(
      Icon(h, {
        icon: "chevronRight",
        size: "xsm",
        xstyle: [
          treeStyles.chevronIcon,
          options.isExpanded
            ? treeStyles.chevronIconExpanded
            : treeStyles.chevronIconCollapsed,
        ],
      }),
    );

export const treeCell = <M, R>(
  h: Html.H<M>,
  options: {
    readonly depth: number;
    readonly indent: TableTreeIndent | undefined;
    readonly isExpanded: boolean | undefined;
    readonly isCompact: boolean;
    readonly rowLabel: string | undefined;
    readonly onToggle: M;
  },
  content: View.Input<M, R>,
) => {
  const { depth, isExpanded } = options;
  return withStyleX(elementOf(h, "div"), treeStyles.cell, {
    paddingInlineStart:
      depth === 0
        ? undefined
        : `calc(${String(depth)} * ${INDENT_STEP[options.indent ?? "md"]})`,
  }).children(
    isExpanded === undefined
      ? withStyleX(elementOf(h, "span"), treeStyles.leafSpacer)
      : treeToggle(h, {
          isExpanded,
          isCompact: options.isCompact,
          label: toggleName(isExpanded, options.rowLabel),
          onToggle: options.onToggle,
        }),
    content,
  );
};

export const expandAllHeading = <M, R>(
  h: Html.H<M>,
  options: {
    readonly isAllExpanded: boolean;
    readonly isCompact: boolean;
    readonly onToggle: M;
  },
  heading: View.Input<M, R>,
) =>
  withStyleX(elementOf(h, "div"), treeStyles.headerCell).children(
    treeToggle(h, {
      isExpanded: options.isAllExpanded,
      isCompact: options.isCompact,
      label: options.isAllExpanded ? "Collapse all rows" : "Expand all rows",
      onToggle: options.onToggle,
    }),
    heading,
  );

export const panelToggleHeading = <M>(h: Html.H<M>) =>
  VisuallyHidden(h).children("Row expansion");

export const panelToggle = <M>(
  h: Html.H<M>,
  options: {
    readonly isOpen: boolean;
    readonly rowLabel: string | undefined;
    /** The tree's toggle in the same row already has the row's name. */
    readonly isBesideTree: boolean;
    readonly panelId: string;
    readonly onToggle: M;
  },
) =>
  withStyleX(elementOf(h, "button"), [
    expansionStyles.chevronButton,
    chevronOffsetStyles.button,
  ])
    .attr("type", "button")
    .attr("data-expansion-toggle", "")
    .attr(
      "aria-label",
      options.isBesideTree
        ? `${options.isOpen ? "Hide" : "Show"} details of ${options.rowLabel ?? "row"}`
        : toggleName(options.isOpen, options.rowLabel),
    )
    .attr("aria-expanded", options.isOpen ? "true" : "false")
    .attr("aria-controls", options.isOpen ? options.panelId : undefined)
    .on("click", options.onToggle)
    .children(
      Icon(h, {
        icon: "chevronRight",
        size: "xsm",
        xstyle: [
          expansionStyles.chevron,
          options.isOpen
            ? expansionStyles.chevronExpanded
            : expansionStyles.chevronCollapsed,
        ],
      }),
    );
