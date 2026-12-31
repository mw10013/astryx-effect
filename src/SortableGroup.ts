/**
 * The kit's `SortableGroup`, several lists between which the user moves rows,
 * such as a board's columns. Astryx has none, so each list is drawn as
 * `SortableList` draws its one, with the same handles, insertion line, copy
 * and announcements. The caller lays the lists out, with their headings. The
 * kit owns the behavior, as `effect/ui/kit/SortableGroup` documents it: the
 * caller owns the rows and applies what `Moved` reports.
 *
 * An empty list is a dashed box one row high, which fills with the accent
 * while a row would land in it. A list grows to fill a flex column, so a row
 * can be dropped below the last one.
 *
 * Left out: what `SortableList` leaves out, and `edge`, which reaches into the
 * padding of one container around one list.
 */

import {
  borderVars,
  colorVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import * as KitSortableGroup from "effect/ui/kit/SortableGroup";
import type * as View from "effect/ui/View";

import { elementOf, type ElementOf, withStyleX } from "./internal.ts";
import { listElement, type ListFrame } from "./List.ts";
import { sortableMotion } from "./sortableMotion.ts";
import {
  announceInEnglish,
  nameOf,
  sortableFrame,
  sortableHint,
  type SortableLookProps,
  sortablePreview,
  type SortableRow,
  sortableRows,
  sortableStatus,
} from "./sortableRows.ts";

const DROP_TARGET = ":is([data-drop-target])";

const styles = stylex.create({
  contents: {
    display: "contents",
  },
  list: {
    flexGrow: 1,
    alignContent: "start",
  },
  empty: {
    boxSizing: "border-box",
    borderWidth: borderVars["--border-width"],
    borderStyle: "dashed",
    borderColor: {
      default: colorVars["--color-border-emphasized"],
      [DROP_TARGET]: colorVars["--color-accent"],
    },
    borderRadius: radiusVars["--radius-element"],
    backgroundColor: {
      default: null,
      [DROP_TARGET]: colorVars["--color-accent-muted"],
    },
  },
});

const LABEL_LINE = `${typeScaleVars["--text-body-size"]} * ${typeScaleVars["--text-body-leading"]}`;
const emptyHeights = stylex.create({
  compact: {
    minBlockSize: `calc(${LABEL_LINE} + 2 * ${spacingVars["--spacing-1"]})`,
  },
  balanced: {
    minBlockSize: `calc(${LABEL_LINE} + 2 * ${spacingVars["--spacing-2"]})`,
  },
  spacious: {
    minBlockSize: `calc(${LABEL_LINE} + 2 * ${spacingVars["--spacing-3"]})`,
  },
});

export interface SortableGroupList<M, R = never> {
  /** Unique in the group; `Moved` reports it. */
  readonly id: string;
  /** The list's accessible name, which the announcements say too. */
  readonly name: string;
  /** Row ids are unique across the group. */
  readonly rows: readonly SortableRow<M, R>[];
}

/** What happened last, with the names of the moved row and of its list. */
export interface SortableGroupNews
  extends KitSortableGroup.SortableGroupAnnouncement {
  readonly name: string;
  readonly listName: string;
}

export interface SortableGroupLookProps
  extends Omit<ListFrame, "edge" | "start">, SortableLookProps {
  /** The sentence a screen reader hears; English by default. */
  readonly announce?: ((news: SortableGroupNews) => string) | undefined;
}

/** The kit's `key`, `props` and `onEmit`; `lists` are its `lists`. */
export type SortableGroupProps<M, R = never> = SortableGroupLookProps & {
  readonly lists: readonly SortableGroupList<M, R>[];
} & Pick<
    View.Child.Options<
      Pick<KitSortableGroup.SortableGroupProps, "disabled">,
      KitSortableGroup.SortableGroupEvents,
      M
    >,
    "key" | "props" | "onEmit"
  >;

/**
 * The kit's `SortableGroup` with Astryx's look. `layout` places the lists: it
 * gets a function that draws one by its `id`, and draws every one, the empty
 * ones too.
 */
export const SortableGroup = <M, R = never, L = never>(
  h: Html.H<M>,
  props: SortableGroupProps<M, R>,
  layout: (
    list: (id: string) => ElementOf<M, "ol" | "ul", R>,
  ) => View.Input<M, L>,
): View.Child<M, Types.NoInfer<R | L>> => {
  const names = new Map(
    props.lists.flatMap(({ id, name, rows }) => [
      [`list:${id}`, name] as const,
      ...rows.map((row) => [`row:${row.id}`, nameOf(row)] as const),
    ]),
  );
  const announce =
    props.announce ??
    ((news: SortableGroupNews) =>
      announceInEnglish(news, news.name, news.listName));
  return KitSortableGroup.SortableGroup(h, {
    key: props.key,
    props: {
      ...props.props,
      lists: props.lists.map(({ id, rows }) => ({
        id,
        items: rows.map((row) => row.id),
      })),
    },
    onEmit: props.onEmit,
    view: (sortable) => {
      const { announcement, moving } = sortable;
      const source = props.lists.find(({ id }) => id === moving?.from.list);
      const drawList = (id: string): ElementOf<M, "ol" | "ul", R> => {
        const list = props.lists.find((candidate) => candidate.id === id);
        if (list === undefined)
          throw new Error(`SortableGroup: no list with id "${id}" in lists`);
        return sortable
          .list({
            element: listElement(
              h,
              {
                ...props,
                xstyle: [
                  styles.list,
                  list.rows.length === 0
                    ? [
                        styles.empty,
                        emptyHeights[props.density ?? "balanced"],
                        props.xstyle,
                      ]
                    : sortableFrame(props, props).xstyle,
                ],
              },
              { isBoxed: true },
            ),
            id,
          })
          .attr("aria-label", list.name)
          .children(sortableRows(h, sortable, props, props, list.rows));
      };
      return sortable
        .root(withStyleX(elementOf(h, "div"), styles.contents))
        .children(
          layout(drawList),
          source &&
            sortablePreview(h, sortable, props, props, source.rows, moving?.id),
          sortableHint(h, announcement),
          sortableStatus(
            h,
            sortable,
            announcement &&
              announce({
                ...announcement,
                name: names.get(`row:${announcement.id}`) ?? announcement.id,
                listName:
                  names.get(`list:${announcement.list}`) ?? announcement.list,
              }),
          )
            .key("sortable-status")
            .onMount(
              sortableMotion({
                moving: sortable.moving?.id,
                dropped: announcement?._tag === "Dropped",
              }),
            ),
        );
    },
  });
};
