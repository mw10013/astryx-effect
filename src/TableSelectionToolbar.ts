// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TableSelectionToolbar`, ported from Astryx 0.7.35
 * `Table/TableSelectionToolbar.tsx`: a `Toolbar` of the caller's bulk actions,
 * then how many rows are selected and a button that unselects them all. It
 * draws nothing while no row is selected.
 *
 * `selectedKeys` is the `Table`'s, from the caller's Model, and
 * `onClearSelection` the message Unselect All sends. The other props are
 * `Toolbar`'s: `props.items` lists the caller's own items, and Unselect All
 * joins them as the last.
 *
 * Unselect All goes away with the toolbar, and focus with it, so the caller
 * moves focus on when it clears the selection.
 */

import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { Button } from "./Button.ts";
import { elementOf, type OmittedProps } from "./internal.ts";
import { LOCALE } from "./locale.ts";
import {
  Toolbar,
  type ToolbarLookProps,
  type ToolbarProps,
} from "./Toolbar.ts";

/** The props that draw the toolbar, with Astryx's names and values. */
export interface TableSelectionToolbarLookProps<M, R = never> extends Omit<
  ToolbarLookProps<M, R>,
  "endContent" | "label"
> {
  /** The `Table`'s selected keys. */
  readonly selectedKeys: readonly string[];
  /** The message Unselect All sends, to empty `selectedKeys`. */
  readonly onClearSelection: M;
  /** The toolbar's accessible name, `Bulk actions` by default. */
  readonly label?: string | undefined;
  /** Drawn in place of "3 selected". */
  readonly renderSelectionLabel?:
    | ((selectedCount: number) => View.Input<M, R>)
    | undefined;
  /** The label of the button that clears, `Unselect All` by default. */
  readonly clearLabel?: string | undefined;
}

/** `Toolbar`'s `key` and `props`, whose `items` are the caller's own. */
export type TableSelectionToolbarProps<
  M,
  R = never,
> = TableSelectionToolbarLookProps<M, R> &
  Pick<ToolbarProps<M>, "key"> & {
    readonly props?: Partial<ToolbarProps<M>["props"]> | undefined;
  };

export const TableSelectionToolbarOmittedProps = {
  selection: {
    rule: "kit-owns-it",
    reason:
      "`useTableSelectionState`'s state; here `selectedKeys` and `onClearSelection`, as the caller's Model holds the selection.",
  },
  orientation: {
    rule: "kit-owns-it",
    reason: "The kit's `props.orientation`.",
  },
} satisfies OmittedProps;

const CLEAR_ITEM = "table-selection-toolbar-clear";

const COUNT = new Intl.NumberFormat(LOCALE);

/** Bulk actions for a `Table`'s selected rows, or `null` with none selected. */
export const TableSelectionToolbar = <M, R = never>(
  h: Html.H<M>,
  {
    selectedKeys,
    onClearSelection,
    renderSelectionLabel,
    clearLabel = "Unselect All",
    label = "Bulk actions",
    size = "sm",
    variant = "muted",
    props,
    ...look
  }: TableSelectionToolbarProps<M, R>,
) => {
  const count = selectedKeys.length;
  return count === 0
    ? null
    : Toolbar<M, R>(h, {
        ...look,
        label,
        size,
        variant,
        props: {
          ...props,
          items: [...(props?.items ?? []), { value: CLEAR_ITEM }],
        },
        endContent: (toolbar) => [
          h.span
            .attr("aria-live", "polite")
            .attr("aria-atomic", "true")
            .children(
              renderSelectionLabel?.(count) ??
                `${COUNT.format(count)} selected`,
            ),
          Button(h, {
            label: clearLabel,
            variant: "ghost",
            size,
            element: toolbar.button({
              element: elementOf(h, "button").on("click", onClearSelection),
              value: CLEAR_ITEM,
            }),
          }),
        ],
      });
};
