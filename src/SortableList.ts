/**
 * Astryx's reorderable `List`, its look ported from Astryx 0.7.35 `List` with
 * `reorderable` and drawn on the kit's `SortableList`: `List`'s rows, each with
 * a grip handle to drag it by. The kit owns the behavior, as
 * `effect/ui/kit/SortableList` documents it: the caller owns the order and
 * applies what `Reordered` reports. A mouse can also drag a row by its body,
 * outside its controls. Pressing a handle picks its row up, the arrow keys
 * move the landing line, and a second press drops it; Astryx moves the row
 * itself at each key.
 *
 * While a row is dragged, its copy follows the pointer. The copy leaves out a
 * slot that holds a component, since one view can't draw a component twice.
 *
 * The handle hint moves the landing line and Done drops the row.
 * Escape cancels. Rows glide into place on drop unless motion is reduced.
 * The port omits the kit's `orientation`, since Astryx's list is vertical.
 */

import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import * as KitSortableList from "effect/ui/kit/SortableList";
import type * as View from "effect/ui/View";

import { listBox, listElement, listHeader, type ListProps } from "./List.ts";
import { sortableMotion } from "./sortableMotion.ts";
import {
  announceInEnglish,
  nameOf,
  sortableFrame,
  type SortableLookProps,
  sortablePreview,
  type SortableRow,
  sortableRows,
  sortableStatus,
} from "./sortableRows.ts";

export type {
  SortableHandlePlacement,
  SortableHandleRevealBehavior,
  SortableRow,
} from "./sortableRows.ts";

/** What happened last, with the moved row's `name`. */
export interface SortableListNews
  extends KitSortableList.SortableListAnnouncement {
  readonly name: string;
}

export interface SortableListLookProps<M, R = never>
  extends ListProps<M, R>, SortableLookProps {
  /** Names a list without a `header`. */
  readonly label?: string | undefined;
  /** The sentence a screen reader hears; English by default. */
  readonly announce?: ((news: SortableListNews) => string) | undefined;
}

/** The kit's `key`, `props` and `onEmit`; the rows' ids are its `items`. */
export type SortableListProps<M, R = never> = SortableListLookProps<M, R> &
  Pick<
    View.Child.Options<
      Pick<KitSortableList.SortableListProps, "disabled">,
      KitSortableList.SortableListEvents,
      M
    >,
    "key" | "props" | "onEmit"
  >;

/**
 * The kit's `SortableList` with Astryx's look: a `List` whose rows the user
 * puts in order. Each row is a `ListItem`'s props with an `id`.
 */
export const SortableList = <M, R = never>(
  h: Html.H<M>,
  props: SortableListProps<M, R>,
  rows: readonly SortableRow<M, R>[],
): View.Child<M, Types.NoInfer<R>> => {
  const names = new Map(rows.map((row) => [row.id, nameOf(row)]));
  const announce =
    props.announce ??
    ((news: SortableListNews) => announceInEnglish(news, news.name));
  return KitSortableList.SortableList(h, {
    key: props.key,
    props: { ...props.props, items: rows.map(({ id }) => id) },
    onEmit: props.onEmit,
    view: (sortable) => {
      const { announcement } = sortable;
      const { header, label, labelledBy } = listHeader(h, props);
      return listBox(h, props, { hasHeader: header !== undefined }).children(
        header,
        sortable
          .list(listElement(h, sortableFrame(props, props), { isBoxed: true }))
          .attr("aria-label", label ?? props.label)
          .attr("aria-labelledby", labelledBy)
          .children(
            sortableRows(h, sortable, props, props, rows, announcement),
          ),
        sortablePreview(h, sortable, props, props, rows, sortable.moving?.id),
        sortableStatus(
          h,
          sortable,
          announcement &&
            announce({
              ...announcement,
              name: names.get(announcement.id) ?? announcement.id,
            }),
        ).onMount(
          sortableMotion({
            moving: sortable.moving?.id,
            dropped: announcement?._tag === "Dropped",
          }),
        ),
      );
    },
  });
};
