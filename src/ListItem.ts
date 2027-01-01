// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ListItem`, ported from Astryx 0.7.35 `List/ListItem.tsx`: an
 * `<li>` drawn as `Item`'s row, with its list's marker, dividers and edge
 * treatment. Those styles are copied, since Astryx keeps them private.
 *
 * Astryx's row reads its list's `density`, `hasDividers`, `edge` and
 * `listStyle` from a React context; here `List` passes them as the third
 * argument, and `SortableList` passes the reorder handle as the fourth.
 */

import { touchHitAreaStyles } from "@astryxdesign/core/internal/touchHitArea.stylex";
import type { ItemAlign } from "@astryxdesign/core/Item";
import {
  borderVars,
  colorVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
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
  itemActionOmissions,
  type ItemDensity,
  type ItemEdgeControl,
  type ItemProps,
  itemRow,
} from "./Item.ts";
import { swipedRow, type SwipeOptions } from "./itemSwipe.ts";

export type { ItemAlign as ListItemAlign } from "@astryxdesign/core/Item";
export type ListDensity = ItemDensity;
export type ListEdge = "padded" | "flush" | "outset" | "bleed";
export type ListStyle = "none" | "disc" | "decimal" | "circle";

/** What a row reads from its `List`, which Astryx passes in a context. */
export interface ListSettings {
  readonly density: ListDensity;
  readonly hasDividers: boolean;
  readonly edge: ListEdge;
  readonly listStyle: ListStyle;
}

/** A row outside a `List`, as Astryx draws one without its context. */
const NO_LIST: ListSettings = {
  density: "balanced",
  hasDividers: false,
  edge: "padded",
  listStyle: "none",
};

// Copied from Astryx 0.7.35 `List/ListItem.tsx`.
const styles = stylex.create({
  numberColumns: {
    display: {
      default: "flex",
      "@supports (grid-template-columns: subgrid)": "grid",
    },
    gridTemplateColumns: "subgrid",
    gridColumn: "1 / -1",
  },
  withCounter: {
    counterIncrement: "astryx-list",
  },
  edgeFlush: {
    "--_item-inset-inline": "0px",
  },
  edgeOutset: {
    marginInlineStart:
      "max(var(--container-padding-inline-start, 0px) - var(--_item-inset-inline), 0px)",
    marginInlineEnd:
      "max(var(--container-padding-inline-end, 0px) - var(--_item-inset-inline), 0px)",
  },
  edgeBleed: {
    paddingInlineStart:
      "max(var(--container-padding-inline-start, 0px), var(--_item-inset-inline))",
    paddingInlineEnd:
      "max(var(--container-padding-inline-end, 0px), var(--_item-inset-inline))",
    borderRadius: 0,
    borderStartStartRadius: {
      default: null,
      ":first-child": "var(--_list-corner-start-start, 0px)",
    },
    borderStartEndRadius: {
      default: null,
      ":first-child": "var(--_list-corner-start-end, 0px)",
    },
    borderEndStartRadius: {
      default: null,
      ":last-child": "var(--_list-corner-end-start, 0px)",
    },
    borderEndEndRadius: {
      default: null,
      ":last-child": "var(--_list-corner-end-end, 0px)",
    },
  },
  withDivider: {
    borderBlockEndWidth: borderVars["--border-width"],
    borderBlockEndStyle: "solid",
    borderBlockEndColor: colorVars["--color-border"],
    ":last-child": {
      borderBlockEndWidth: 0,
    },
  },
  noRadius: {
    borderRadius: 0,
  },
});

const MARKER_DOT_SIZE = 6;
const COUNTER_HANG = "calc(-1 * var(--_item-inset-inline))";

// Copied from Astryx 0.7.35 `List/ListItem.tsx`.
const markerStyles = stylex.create({
  container: {
    alignSelf: "baseline",
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: spacingVars["--spacing-4"],
    marginInlineEnd: "var(--_item-marker-room)",
    marginTop: `calc((1em * ${typeScaleVars["--text-body-leading"]} - ${String(MARKER_DOT_SIZE)}px) / 2)`,
  },
  dot: {
    width: MARKER_DOT_SIZE,
    height: MARKER_DOT_SIZE,
    borderRadius: "50%",
    backgroundColor: colorVars["--color-text-primary"],
  },
  circle: {
    width: MARKER_DOT_SIZE,
    height: MARKER_DOT_SIZE,
    borderRadius: "50%",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colorVars["--color-text-primary"],
    backgroundColor: "transparent",
  },
  number: {
    alignSelf: "baseline",
    display: "flex",
    justifyContent: "flex-end",
    flexShrink: 0,
    color: colorVars["--color-text-primary"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    fontVariantNumeric: "tabular-nums",
    minWidth: spacingVars["--spacing-4"],
    width: "auto",
    whiteSpace: "nowrap",
  },
  decimal: {
    "::before": {
      content: 'counter(astryx-list) "."',
      marginInlineStart: COUNTER_HANG,
    },
  },
});

/** The props that draw a row, with Astryx's names and values. */
export interface ListItemLookProps<M, R = never> {
  /** Stable row identity for animated inserts, removals and moves. */
  readonly itemKey?: string | number | undefined;
  /** The primary content; a string stays on one line. */
  readonly label: View.Input<M, R>;
  /** Below the label; a string stays on one line. */
  readonly description?: View.Input<M, R> | undefined;
  /** Before the label, such as an icon or an avatar. */
  readonly startContent?: View.Input<M, R> | undefined;
  /** After the label, such as a badge or a chevron. */
  readonly endContent?: View.Input<M, R> | undefined;
  /** Makes the label and description a link. */
  readonly href?: string | undefined;
  /** The link's `target`. */
  readonly target?: string | undefined;
  /** The link's `rel`. */
  readonly rel?: string | undefined;
  /** How the slots sit against the label; `center` by default. */
  readonly align?: ItemAlign | undefined;
  /** Dims the row; its button or link keeps its tab stop and cannot act. */
  readonly isDisabled?: boolean | undefined;
  /** Fills the row and marks it `aria-current="true"`. */
  readonly isSelected?: boolean | undefined;
  /** StyleX styles merged after the row's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface SwipedListItemLookProps<
  M,
  R = never,
> extends ListItemLookProps<M, R> {
  /** Actions a finger's swipe shows beside the row. A disabled row has none. */
  readonly swipe: SwipeOptions<M, R>;
}

export interface ListItemProps<M, R = never> extends ListItemLookProps<M, R> {
  /** Sent when the row is pressed; makes it a button. */
  readonly onPress?: ItemProps<M>["onPress"];
}

export const ListItemOmittedProps = {
  ...itemActionOmissions,
} satisfies OmittedProps;

const listRow = <M, R>(
  h: Html.H<M>,
  props: ListItemProps<M, R>,
  list: ListSettings,
  handle: ItemEdgeControl<M, R> | undefined,
): ElementOf<M, "li", R> => {
  const { density, hasDividers, edge, listStyle } = list;
  const usesNumberColumns = listStyle === "decimal";
  const span = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "span"), styled);
  const marker =
    listStyle === "none"
      ? undefined
      : listStyle === "decimal"
        ? span([markerStyles.number, markerStyles.decimal])
        : span([markerStyles.container]).children(
            span([
              listStyle === "disc" ? markerStyles.dot : markerStyles.circle,
            ]),
          );
  return withThemeProps(
    itemRow(
      h,
      {
        ...props,
        as: "li",
        marker,
        density,
        xstyle: [
          touchHitAreaStyles.room,
          list !== NO_LIST && touchHitAreaStyles.member,
          usesNumberColumns && styles.numberColumns,
          listStyle !== "none" && styles.withCounter,
          hasDividers && styles.withDivider,
          hasDividers && styles.noRadius,
          edge === "flush" && styles.edgeFlush,
          edge === "outset" && styles.edgeOutset,
          edge === "bleed" && styles.edgeBleed,
          props.xstyle,
        ],
      },
      {
        hasMarkerColumn: usesNumberColumns,
        edgeControl: handle,
      },
    ),
    "list-item",
    {},
  );
};

/**
 * One row of a `List` with Astryx's look. `list` is the list's settings,
 * which `List` passes; without it, the row draws as Astryx's does outside a
 * list. Returns the `<li>` builder, its content already drawn. With `swipe`,
 * returns a component keyed by `swipe.key`.
 */
export function ListItem<M, R = never>(
  h: Html.H<M>,
  props: ListItemProps<M, R> & SwipedListItemLookProps<M, R>,
  list?: ListSettings,
): View.Child<M, Types.NoInfer<R>>;
export function ListItem<M, R = never>(
  h: Html.H<M>,
  props: ListItemProps<M, R> & { readonly swipe?: undefined },
  list?: ListSettings,
  handle?: ItemEdgeControl<M, R>,
): ElementOf<M, "li", R>;
export function ListItem<M, R = never>(
  h: Html.H<M>,
  {
    swipe,
    ...props
  }: ListItemProps<M, R> & { readonly swipe?: SwipeOptions<M, R> | undefined },
  list: ListSettings = NO_LIST,
  handle?: ItemEdgeControl<M, R>,
): ElementOf<M, "li", R> | View.Child<M, Types.NoInfer<R>> {
  const element = listRow(h, props, list, handle);
  const row =
    props.itemKey === undefined
      ? element
      : element
          .key(String(props.itemKey))
          .attr("data-astryx-item-key", String(props.itemKey));
  return swipe === undefined
    ? row
    : swipedRow(h, swipe, { isDisabled: props.isDisabled === true }, row);
}
