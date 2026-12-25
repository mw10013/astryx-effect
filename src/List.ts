// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `List`, ported from Astryx 0.7.35 `List/List.tsx` to an Effect UI
 * view function: a `<ul>`, or an `<ol>` for `listStyle="decimal"`, of
 * `ListItem` rows, with an optional header that names it. The styles are
 * copied, since Astryx keeps them private.
 *
 * The rows are the third argument, each a `ListItem`'s props, where Astryx
 * takes `ListItem` children; the list draws each with its `density`,
 * `hasDividers`, `edge` and `listStyle`, which Astryx passes in a context.
 *
 * Left out: reordering (`reorderable`) and the animated layout
 * (`animatedLayout`).
 */

import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import {
  type ListDensity,
  type ListEdge,
  ListItem,
  type ListItemProps,
  type ListSettings,
  type ListStyle,
} from "./ListItem.ts";

export type { ListDensity, ListEdge, ListStyle } from "./ListItem.ts";

// Copied from Astryx 0.7.35 `List/List.tsx`.
const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
  },
  list: {
    margin: 0,
    paddingInlineStart: 0,
    listStyleType: "none",
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
    overflowInline: "clip",
    isolation: { default: null, "@media (pointer: coarse)": "isolate" },
  },
  numberColumns: {
    display: {
      default: "flex",
      "@supports (grid-template-columns: subgrid)": "grid",
    },
    gridTemplateColumns: "max-content minmax(0, 1fr)",
    columnGap: spacingVars["--spacing-2"],
  },
  reachesContainerPadding: {
    marginInlineStart: "calc(-1 * var(--container-padding-inline-start, 0px))",
    marginInlineEnd: "calc(-1 * var(--container-padding-inline-end, 0px))",
    width:
      "calc(100% + var(--container-padding-inline-start, 0px) + var(--container-padding-inline-end, 0px))",
  },
  bleedCorners: {
    "--_list-corner-start-start": {
      default: "0px",
      ":first-child":
        "max(0px, var(--container-corner-start-start, 0px) - var(--container-padding-block-start, 0px))",
    },
    "--_list-corner-start-end": {
      default: "0px",
      ":first-child":
        "max(0px, var(--container-corner-start-end, 0px) - var(--container-padding-block-start, 0px))",
    },
    "--_list-corner-end-start": {
      default: "0px",
      ":last-child":
        "max(0px, var(--container-corner-end-start, 0px) - var(--container-padding-block-end, 0px))",
    },
    "--_list-corner-end-end": {
      default: "0px",
      ":last-child":
        "max(0px, var(--container-corner-end-end, 0px) - var(--container-padding-block-end, 0px))",
    },
  },
  bleedCornersBelowHeader: {
    "--_list-corner-start-start": "0px",
    "--_list-corner-start-end": "0px",
    "--_list-corner-end-start": {
      default: "0px",
      ":last-child":
        "max(0px, var(--container-corner-end-start, 0px) - var(--container-padding-block-end, 0px))",
    },
    "--_list-corner-end-end": {
      default: "0px",
      ":last-child":
        "max(0px, var(--container-corner-end-end, 0px) - var(--container-padding-block-end, 0px))",
    },
  },
  withDividers: {
    rowGap: 0,
  },
  withCounter: {
    counterReset: "astryx-list",
  },
  header: {
    marginBottom: spacingVars["--spacing-2"],
  },
});

export interface ListProps<M, R = never> {
  /**
   * Only for a `header` that is not a string, which names its list by an ID
   * made from `key`. Give each such list in one view its own.
   */
  readonly key?: string | undefined;
  /** The rows' spacing; `balanced` by default. */
  readonly density?: ListDensity | undefined;
  /** Draws a divider between rows. */
  readonly hasDividers?: boolean | undefined;
  /**
   * Where the rows' text, dividers and fills sit against the list's edges
   * and its container's padding; `padded` by default.
   */
  readonly edge?: ListEdge | undefined;
  /** Drawn above the list, which it names. */
  readonly header?: View.Input<M, R> | undefined;
  /** The row marker; `decimal` makes the list an `<ol>`. `none` by default. */
  readonly listStyle?: ListStyle | undefined;
  /** The first number of a `decimal` list; 1 by default. */
  readonly start?: number | undefined;
  /** StyleX styles merged after the list's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const ListOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument, each row's `ListItem` props.",
  },
  animatedLayout: {
    rule: "out-of-scope",
    reason: "The rows' layout animation when they are added or removed.",
  },
  reorderable: {
    rule: "out-of-scope",
    reason: "Dragging rows to reorder them, with their handles.",
  },
  edgeCompensation: {
    rule: "out-of-scope",
    reason: 'Deprecated; `edge="outset"` does its job.',
  },
} satisfies OmittedProps;

/**
 * A list of rows with Astryx's look. Returns the list's builder, or, with a
 * `header`, the box holding the header and the list.
 */
export const List = <M, R = never>(
  h: Html.H<M>,
  props: ListProps<M, R>,
  items: readonly ListItemProps<M, R>[],
): ElementOf<M, "ol" | "ul", R> | ElementOf<M, "div", R> => {
  const list: ListSettings = {
    density: props.density ?? "balanced",
    hasDividers: props.hasDividers === true,
    edge: props.edge ?? "padded",
    listStyle: props.listStyle ?? "none",
  };
  const { edge, listStyle } = list;
  const isOrdered = listStyle === "decimal";
  const start = props.start ?? 1;
  const hasHeader = props.header !== undefined && props.header !== null;
  const label = typeof props.header === "string" ? props.header : undefined;
  const headerId =
    hasHeader && label === undefined
      ? h.id("list-header", props.key)
      : undefined;
  const isBleed = edge === "bleed";
  const listElement = withStyleX(
    withThemeProps(elementOf(h, isOrdered ? "ol" : "ul"), "list", {
      density: list.density,
      listStyle,
    }),
    [
      styles.list,
      isOrdered && styles.numberColumns,
      list.hasDividers && styles.withDividers,
      (edge === "outset" || isBleed) && styles.reachesContainerPadding,
      isBleed && !hasHeader && styles.bleedCorners,
      listStyle !== "none" && start === 1 && styles.withCounter,
      props.xstyle,
    ],
    listStyle !== "none" && start !== 1
      ? { counterReset: `astryx-list ${String(start - 1)}` }
      : {},
  )
    .attr("aria-label", label)
    .attr("aria-labelledby", headerId)
    .attr("start", isOrdered && start !== 1 ? String(start) : undefined)
    .attr("role", "list")
    .attr("data-container-corner", isBleed && !hasHeader ? "" : undefined)
    .children(items.map((item) => ListItem(h, item, list)));
  if (!hasHeader) return listElement;
  return withStyleX(elementOf(h, "div"), [
    styles.root,
    isBleed && styles.bleedCornersBelowHeader,
  ])
    .attr("data-container-corner", isBleed ? "" : undefined)
    .children(
      withStyleX(elementOf(h, "div"), [styles.header])
        .attr("id", headerId)
        .children(props.header),
      listElement,
    );
};
