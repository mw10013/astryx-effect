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
 * Left out: reordering (`reorderable`), which `SortableList` draws.
 */

import { touchHitAreaStyles } from "@astryxdesign/core/internal/touchHitArea.stylex";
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
import type { SwipeOptions } from "./itemSwipe.ts";
import {
  type ListDensity,
  type ListEdge,
  ListItem,
  type ListItemProps,
  type ListSettings,
  type ListStyle,
} from "./ListItem.ts";
import { type AnimatedLayout, layoutScope, ListLayout } from "./listLayout.ts";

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
  animatedIsolation: { isolation: "isolate" },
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
  /** Glide keyed rows and optionally following content inside an ancestor. */
  readonly animatedLayout?: AnimatedLayout | undefined;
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
  reorderable: {
    rule: "kit-owns-it",
    reason: "`SortableList`, the kit's component with this list's look.",
  },
  edgeCompensation: {
    rule: "out-of-scope",
    reason: 'Deprecated; `edge="outset"` does its job.',
  },
} satisfies OmittedProps;

/** What the list's element and box draw from, without the rows' content. */
export type ListFrame = Omit<
  ListProps<never>,
  "key" | "header" | "animatedLayout"
>;

export const listSettings = (props: ListFrame): ListSettings => ({
  density: props.density ?? "balanced",
  hasDividers: props.hasDividers === true,
  edge: props.edge ?? "padded",
  listStyle: props.listStyle ?? "none",
});

/**
 * The `<ul>` or `<ol>` alone. `isBoxed` leaves the container's corners to the
 * `listBox` around it.
 */
export const listElement = <M>(
  h: Html.H<M>,
  props: ListFrame,
  { isBoxed }: { readonly isBoxed: boolean },
): ElementOf<M, "ol" | "ul"> => {
  const { density, edge, hasDividers, listStyle } = listSettings(props);
  const isOrdered = listStyle === "decimal";
  const start = props.start ?? 1;
  const isBleed = edge === "bleed";
  return withStyleX(
    withThemeProps(elementOf(h, isOrdered ? "ol" : "ul"), "list", {
      density,
      listStyle,
    }),
    [
      styles.list,
      hasDividers
        ? touchHitAreaStyles.blockGroup0
        : touchHitAreaStyles.blockGroupSpacing05,
      isOrdered && styles.numberColumns,
      hasDividers && styles.withDividers,
      (edge === "outset" || isBleed) && styles.reachesContainerPadding,
      isBleed && !isBoxed && styles.bleedCorners,
      listStyle !== "none" && start === 1 && styles.withCounter,
      props.xstyle,
    ],
    listStyle !== "none" && start !== 1
      ? { counterReset: `astryx-list ${String(start - 1)}` }
      : {},
  )
    .attr("start", isOrdered && start !== 1 ? String(start) : undefined)
    .attr("role", "list")
    .attr("data-container-corner", isBleed && !isBoxed ? "" : undefined);
};

/** The box around a list and what is drawn beside it, such as its header. */
export const listBox = <M>(
  h: Html.H<M>,
  props: ListFrame,
  { hasHeader }: { readonly hasHeader: boolean },
): ElementOf<M, "div"> => {
  const isBleed = props.edge === "bleed";
  return withStyleX(elementOf(h, "div"), [
    styles.root,
    isBleed &&
      (hasHeader ? styles.bleedCornersBelowHeader : styles.bleedCorners),
  ]).attr("data-container-corner", isBleed ? "" : undefined);
};

/**
 * A list's header, if it has one, and the attributes that name the list by
 * it: a string is the `aria-label`, anything else is referred to by an ID.
 */
export const listHeader = <M, R>(
  h: Html.H<M>,
  props: Pick<ListProps<M, R>, "header" | "key">,
) => {
  if (props.header === undefined || props.header === null)
    return { header: undefined, label: undefined, labelledBy: undefined };
  const label = typeof props.header === "string" ? props.header : undefined;
  const id = label === undefined ? h.id("list-header", props.key) : undefined;
  return {
    header: withStyleX(elementOf(h, "div"), [styles.header])
      .attr("id", id)
      .children(props.header),
    label,
    labelledBy: id,
  };
};

/** One row: `ListItem`'s props, and a `swipe` for some or all of the rows. */
export type ListRowProps<M, R = never> = ListItemProps<M, R> & {
  readonly swipe?: SwipeOptions<M, R> | undefined;
};

/**
 * A list of rows with Astryx's look. Returns the list's builder, or, with a
 * `header`, the box holding the header and the list.
 */
export const List = <M, R = never>(
  h: Html.H<M>,
  props: ListProps<M, R>,
  items: readonly ListRowProps<M, R>[],
): ElementOf<M, "ol" | "ul", R> | ElementOf<M, "div", R> => {
  const settings = listSettings(props);
  const { header, label, labelledBy } = listHeader(h, props);
  const element = listElement(h, props, { isBoxed: header !== undefined });
  const list = (
    props.animatedLayout
      ? withStyleX(element, [styles.animatedIsolation])
          .attr("data-layout-container", layoutScope(props.animatedLayout))
          .onMount(ListLayout())
      : element
  )
    .attr("aria-label", label)
    .attr("aria-labelledby", labelledBy)
    .children(
      items.map(({ swipe, ...item }) =>
        swipe === undefined
          ? ListItem(h, item, settings)
          : ListItem(h, { ...item, swipe }, settings),
      ),
    );
  return header === undefined
    ? list
    : listBox(h, props, { hasHeader: true }).children(header, list);
};
