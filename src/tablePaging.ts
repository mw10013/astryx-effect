// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * A `Table`'s pages and its loading of more rows, with the look of Astryx
 * 0.7.35 `Table/plugins/pagination/useTablePagination.tsx` and
 * `Table/plugins/infiniteScroll/useTableInfiniteScroll.tsx`.
 */

import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import { Button } from "./Button.ts";
import { type ElementOf, elementOf, withStyleX } from "./internal.ts";
import { Pagination, type PaginationProps } from "./Pagination.ts";
import { LOAD_MORE } from "./tableBehavior.ts";

/** Page controls around the table, Astryx's `useTablePagination` config. */
export interface TablePagination<M> extends Omit<
  PaginationProps<M>,
  "onChange" | "xstyle"
> {
  readonly onPageChange: (page: number) => M;
  /** Where the controls go; `below` by default. */
  readonly position?: "below" | "above" | "both" | "none" | undefined;
  /** `center` by default. */
  readonly align?: "center" | "start" | "end" | undefined;
}

/** Rows that load as the user nears the end, `useTableInfiniteScroll`. */
export interface TableInfiniteScroll<M> {
  /** Whether there are more rows to load; `false` takes the button away. */
  readonly hasMore: boolean;
  /** Whether a load runs now. */
  readonly isLoading: boolean;
  /**
   * The message that loads more, sent when the end of the rows comes into
   * view and by the "Load more" button. After a load that added no rows, such
   * as a failed one, only the button sends it.
   */
  readonly onLoadMore: M;
}

const DEFAULT_PAGE_SIZE = 10;

const pageSizeOf = (pageSize: number | undefined) =>
  pageSize !== undefined && Number.isFinite(pageSize)
    ? Math.max(1, Math.floor(pageSize))
    : DEFAULT_PAGE_SIZE;

/** The rows of a 1-based `page`, Astryx's `paginateData`. */
export const paginateTableData = <T>(
  data: readonly T[],
  page: number,
  pageSize?: number,
): readonly T[] => {
  const size = pageSizeOf(pageSize);
  const start = (Math.max(1, Math.floor(page)) - 1) * size;
  return data.slice(start, start + size);
};

/** How many rows come before the page's first. */
export const rowsBeforePage = ({
  page,
  pageSize,
}: Pick<TablePagination<never>, "page" | "pageSize">) =>
  (Math.max(1, Math.floor(page)) - 1) * pageSizeOf(pageSize);

/** Around the table and its page controls, which lay out as its siblings. */
export const pagedStyles = stylex.create({
  contents: { display: "contents" },
});

const styles = stylex.create({
  wrapper: { display: "flex" },
  marginTop: { marginTop: spacingVars["--spacing-2"] },
  marginBottom: { marginBottom: spacingVars["--spacing-2"] },
  center: { justifyContent: "center" },
  start: { justifyContent: "flex-start" },
  end: { justifyContent: "flex-end" },
  surface: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    paddingBlock: spacingVars["--spacing-2"],
    gap: spacingVars["--spacing-2"],
  },
  sentinel: { height: 1, width: "100%", flexShrink: 0 },
  command: { position: "sticky", insetInlineStart: 0, insetInlineEnd: 0 },
});

/** The page controls for one side of the table, if they go there. */
export const pageControls = <M>(
  h: Html.H<M>,
  pagination: TablePagination<M>,
  side: "above" | "below",
) => {
  const { onPageChange, position = "below", align = "center" } = pagination;
  const pageSize = pageSizeOf(pagination.pageSize);
  const totalPages =
    pagination.totalPages ??
    (pagination.totalItems === undefined
      ? undefined
      : Math.ceil(pagination.totalItems / pageSize));
  if (
    (position !== side && position !== "both") ||
    (totalPages === 1 && pagination.hasMore !== true)
  )
    return null;
  const label = pagination.label ?? "Table pagination";
  return withStyleX(elementOf(h, "div"), [
    styles.wrapper,
    side === "below" ? styles.marginTop : styles.marginBottom,
    styles[align],
  ]).children(
    Pagination(h, {
      ...pagination,
      pageSize,
      totalPages,
      onChange: onPageChange,
      label:
        position === "both"
          ? `${label} (${side === "above" ? "top" : "bottom"})`
          : label,
    }),
  );
};

/** The end of the rows: what the scroll watches, then the button. */
export const loadMoreSurface = <M>(
  h: Html.H<M>,
  scroll: TableInfiniteScroll<M>,
  held: {
    readonly end: (element: ElementOf<M, "div">) => ElementOf<M, "div">;
    readonly endKey: string;
  },
) =>
  scroll.hasMore
    ? withStyleX(elementOf(h, "div"), styles.surface)
        .attr(LOAD_MORE, "")
        .children(
          held.end(
            withStyleX(elementOf(h, "div"), styles.sentinel).key(held.endKey),
          ),
          Button(h, {
            label: "Load more",
            isLoading: scroll.isLoading,
            onPress: scroll.onLoadMore,
            xstyle: styles.command,
          }),
        )
    : null;
