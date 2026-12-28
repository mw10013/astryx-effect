/**
 * A list too long to draw whole: the kit's `VirtualList`, which draws only
 * the rows near the visible part of a scrolling box. Astryx has none, so it
 * takes `List`'s look, with `ListItem` rows, in `ScrollableArea`'s viewport.
 *
 * The behavior is the kit's, as `effect/ui/kit/VirtualList` documents it, and
 * so are `key`, `props` and `onEmit`. It measures the rows, so
 * `props.itemSize` is only a first guess at their height.
 */

import { borderVars, focusVars } from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import * as KitVirtualList from "effect/ui/kit/VirtualList";
import type * as View from "effect/ui/View";

import { List } from "./List.ts";
import { type ListDensity, ListItem, type ListItemProps } from "./ListItem.ts";
import { scrollableAreaAround } from "./ScrollableArea.ts";

// Both rings are drawn inward, since the scrolling box, and a card around it,
// would cut them off.
const RING_INSET = `calc(-1 * ${focusVars["--focus-outline-width"]})`;

const styles = stylex.create({
  viewport: {
    outlineOffset: { default: null, ":focus-visible": RING_INSET },
  },
  row: {
    outlineOffset: { default: "0", ":focus-within": RING_INSET },
  },
  // `ListItem` drops the divider of the last row drawn, which here is seldom
  // the list's last. The row would also measure a pixel short.
  dividerBeforeMore: {
    ":last-child": {
      borderBlockEndWidth: borderVars["--border-width"],
    },
  },
});

export interface VirtualListProps<M> extends Pick<
  View.Child.Options<
    Omit<KitVirtualList.VirtualListProps, "horizontal" | "scrollContainer">,
    KitVirtualList.VirtualListEvents,
    M
  >,
  "key" | "props" | "onEmit"
> {
  /** Names the list and its scrolling box. */
  readonly label: string;
  /** The scrolling box's height. A number is pixels; a string is used as is. */
  readonly height: SizeValue;
  /** The rows' spacing; `balanced` by default. */
  readonly density?: ListDensity | undefined;
  /** Draws a divider between rows. */
  readonly hasDividers?: boolean | undefined;
  /** StyleX styles merged after the scrolling box's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/**
 * The kit's `VirtualList` with `List`'s look. `row` gives the `ListItem`
 * props of the row at an index, from 0.
 */
export const VirtualList = <M, R = never>(
  h: Html.H<M>,
  props: VirtualListProps<M>,
  row: (index: number) => ListItemProps<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const density = props.density ?? "balanced";
  const hasDividers = props.hasDividers === true;
  return KitVirtualList.VirtualList(h, {
    key: props.key,
    props: props.props,
    onEmit: props.onEmit,
    view: (list) =>
      scrollableAreaAround(
        h,
        {
          label: props.label,
          height: props.height,
          xstyle: props.xstyle,
        },
        { part: list.viewport, xstyle: styles.viewport },
        list
          .list(List(h, { density, hasDividers }, []))
          .attr("aria-label", props.label)
          .children(
            list.items.map((index) => {
              const item = row(index);
              return list.item({
                element: ListItem(
                  h,
                  {
                    ...item,
                    xstyle: [
                      styles.row,
                      hasDividers &&
                        index < list.count - 1 &&
                        styles.dividerBeforeMore,
                      item.xstyle,
                    ] as unknown as stylex.StyleXStyles,
                  },
                  { density, hasDividers, edge: "padded", listStyle: "none" },
                ).key(props.props.keys?.[index] ?? String(index)),
                index,
              });
            }),
          ),
      ),
  });
};
