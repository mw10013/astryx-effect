// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Pagination`, ported from Astryx 0.7.23
 * `Pagination/Pagination.tsx`. Its styles are copied from that file, which
 * keeps them private, and its strings are Astryx's English catalog.
 *
 * No kit module paginates, so each control is the port's `Button`, the
 * kit's `Button` with Astryx's look, and pressing it sends `onChange` with
 * the page it goes to. The caller's model holds the page, so the controls
 * count from `page` itself, where Astryx counts from an optimistic copy
 * while its transition runs. Previous, next, first and last are icon
 * buttons that a `Tooltip` names on hover and keyboard focus, as Astryx's
 * `tooltip` does; an unavailable one keeps focus, as Astryx's does, and its
 * tooltip is off. The tooltips are keyed by `label`, so two paginations
 * under one parent need different labels.
 *
 * Left out: the polite announcement of each page change, which needs a live
 * region the kit asks the caller for; the `dots` and `input` variants and
 * the page-size selector, with their props; links from `getPageHref`.
 */

import {
  colorVars,
  fontWeightVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import { Button, buttonWithContent } from "./Button.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LOCALE } from "./locale.ts";
import { Text } from "./Text.ts";
import { Tooltip } from "./Tooltip.ts";

/** What sits between previous and next. */
export type PaginationVariant = "pages" | "count" | "compact" | "none";

export type PaginationSize = "sm" | "md";

// Copied from Astryx 0.7.23 `Pagination/Pagination.tsx`.
const styles = stylex.create({
  root: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacingVars["--spacing-4"],
  },
  controls: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    minWidth: 0,
  },
  compactFirst: {
    marginInlineEnd: `calc(-1 * ${spacingVars["--spacing-1"]})`,
  },
  compactLast: {
    marginInlineStart: `calc(-1 * ${spacingVars["--spacing-1"]})`,
  },
  ellipsis: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: sizeVars["--size-element-md"],
    minHeight: sizeVars["--size-element-md"],
    color: colorVars["--color-text-secondary"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    userSelect: "none",
  },
  ellipsisSm: {
    minWidth: sizeVars["--size-element-sm"],
    minHeight: sizeVars["--size-element-sm"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
  infoText: {
    display: "flex",
    alignItems: "center",
    whiteSpace: "nowrap",
  },
  activePage: {
    backgroundColor: colorVars["--color-neutral"],
    fontWeight: fontWeightVars["--font-weight-medium"],
  },
  // Astryx's `rtlStyles.mirror`.
  mirror: {
    transform: { default: null, ':is([dir="rtl"] *)': "scaleX(-1)" },
  },
});

export interface PaginationProps<M> {
  /** The current page, 1-based. */
  readonly page: number;
  /** The message a control sends with the page it goes to. */
  readonly onChange: (page: number) => M;
  /** Counts the pages when `totalPages` is not given. */
  readonly totalItems?: number | undefined;
  /** The page count; wins over `totalItems`. */
  readonly totalPages?: number | undefined;
  /** More pages follow, for a cursor whose total is unknown. */
  readonly hasMore?: boolean | undefined;
  /** Items per page, 10 by default. */
  readonly pageSize?: number | undefined;
  /** `pages` by default. */
  readonly variant?: PaginationVariant | undefined;
  /**
   * First and last buttons beside previous and next, in `compact` only, and
   * only with a known page count.
   */
  readonly hasFirstLast?: boolean | undefined;
  /** Pages previous and next move, 1 by default. */
  readonly step?: number | undefined;
  /** Page buttons on each side of the current one in `pages`, 1 by default. */
  readonly siblingCount?: number | undefined;
  /** `md` by default. */
  readonly size?: PaginationSize | undefined;
  readonly isDisabled?: boolean | undefined;
  /** The navigation landmark's name, `Pagination` by default. */
  readonly label?: string | undefined;
  /** StyleX styles merged after the landmark's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

type PageSlot = number | "...";

/**
 * The pages `pages` draws, with `"..."` for each run left out: the first,
 * the last, and `siblingCount` on each side of the current page.
 * Copied from Astryx 0.7.23 `Pagination/Pagination.tsx`.
 */
export const generatePageRange = (
  currentPage: number,
  totalPages: number,
  siblingCount: number,
): readonly PageSlot[] => {
  const totalSlots = 5 + 2 * siblingCount;
  const run = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => from + i);
  if (totalPages <= totalSlots) return run(1, totalPages);
  const left = Math.max(currentPage - siblingCount, 1);
  const right = Math.min(currentPage + siblingCount, totalPages);
  const showLeft = left > 2;
  const showRight = right < totalPages - 1;
  const edge = 3 + 2 * siblingCount;
  if (!showLeft && showRight) return [...run(1, edge), "...", totalPages];
  if (showLeft && !showRight)
    return [1, "...", ...run(totalPages - edge + 1, totalPages)];
  return [1, "...", ...run(left, right), "...", totalPages];
};

const NUMBER = new Intl.NumberFormat(LOCALE);
const n = (value: number) => NUMBER.format(value);

const pages = (count: number) => (count === 1 ? "page" : "pages");

/**
 * Page controls in a navigation landmark: previous and next, with what
 * `variant` draws between them. Draws nothing when the total is zero.
 */
export const Pagination = <M>(h: Html.H<M>, props: PaginationProps<M>) => {
  const variant = props.variant ?? "pages";
  const size = props.size ?? "md";
  const isSm = size === "sm";
  const isDisabled = props.isDisabled === true;
  const label = props.label ?? "Pagination";
  const pageSize =
    props.pageSize !== undefined && Number.isFinite(props.pageSize)
      ? Math.max(1, Math.floor(props.pageSize))
      : 10;
  const step =
    props.step !== undefined && Number.isInteger(props.step) && props.step >= 1
      ? props.step
      : 1;
  const siblingCount = props.siblingCount ?? 1;
  const { page, totalItems } = props;
  const totalPages =
    props.totalPages ??
    (totalItems === undefined ? undefined : Math.ceil(totalItems / pageSize));
  if (totalItems !== undefined && totalItems <= 0) return null;
  if (totalPages !== undefined && totalPages <= 0) return null;

  const hasPrevious = page > 1;
  const hasNext =
    totalPages === undefined ? props.hasMore === true : page < totalPages;
  const clamp = (target: number) =>
    totalPages === undefined
      ? Math.max(target, 1)
      : Math.min(Math.max(target, 1), totalPages);
  const showFirstLast =
    variant === "compact" &&
    props.hasFirstLast === true &&
    totalPages !== undefined;

  const arrow = (options: {
    readonly key: string;
    readonly label: string;
    readonly icon:
      | "chevronLeft"
      | "chevronRight"
      | "chevronsLeft"
      | "chevronsRight";
    readonly target: number;
    readonly isAvailable: boolean;
    readonly rowEnd?: "first" | "last" | undefined;
    readonly xstyle?: stylex.StyleXStyles | undefined;
  }) => {
    const disabled = isDisabled || !options.isAvailable;
    return Tooltip(h, {
      key: `pagination-${label}-${options.key}`,
      content: options.label,
      props: { disabled },
      view: ({ trigger }) =>
        withThemeProps(
          Button(h, {
            label: options.label,
            variant: "ghost",
            size,
            isIconOnly: true,
            icon: Icon(h, {
              icon: options.icon,
              size: isSm ? "sm" : "md",
              xstyle: styles.mirror,
            }),
            xstyle: options.xstyle,
            tooltip: trigger,
            props: { disabled, focusableWhenDisabled: !isDisabled },
            onPress: props.onChange(options.target),
          }),
          "pagination-item",
          {
            first: options.rowEnd === "first" ? "first" : undefined,
            last: options.rowEnd === "last" ? "last" : undefined,
          },
        ),
    });
  };

  const indicator = () => {
    switch (variant) {
      case "pages": {
        if (totalPages === undefined) return null;
        const range = generatePageRange(page, totalPages, siblingCount);
        return range.map((item, index) => {
          if (item === "...") {
            return withStyleX(
              withThemeProps(elementOf(h, "span"), "pagination-ellipsis", {}),
              [styles.ellipsis, isSm && styles.ellipsisSm],
            )
              .attr("aria-hidden", "true")
              .key(`ellipsis-${String(range[index - 1])}`)
              .children("…");
          }
          const isActive = item === page;
          const name = `Go to page ${n(item)}`;
          return withThemeProps(
            buttonWithContent(
              h,
              {
                label: name,
                variant: "ghost",
                size,
                xstyle: isActive ? styles.activePage : undefined,
                props: { disabled: isDisabled },
                onPress: props.onChange(item),
              },
              String(item),
            ),
            "pagination-item",
            { selected: isActive ? "selected" : undefined },
          )
            .attr("aria-current", isActive ? "page" : undefined)
            .key(`page-${String(item)}`);
        });
      }
      case "count": {
        if (totalItems === undefined) return null;
        const from = (page - 1) * pageSize + 1;
        const to = Math.min(page * pageSize, totalItems);
        return withStyleX(elementOf(h, "span"), styles.infoText).children(
          Text(h, { type: "body", size: "sm", color: "secondary" }).children(
            `${n(from)}–${n(to)} of ${n(totalItems)}`,
          ),
        );
      }
      case "compact": {
        if (totalPages === undefined) return null;
        return withStyleX(elementOf(h, "span"), styles.infoText).children(
          Text(h, { type: "body", size: "sm", color: "secondary" }).children(
            `Page ${n(page)} of ${n(totalPages)}`,
          ),
        );
      }
      case "none": {
        return null;
      }
    }
  };

  return withStyleX(
    withThemeProps(elementOf(h, "nav"), "pagination", { variant, size }),
    [styles.root, props.xstyle],
  )
    .attr("aria-label", label)
    .children(
      withStyleX(
        withThemeProps(elementOf(h, "div"), "pagination-list", {
          variant,
          size,
        }),
        styles.controls,
      ).children(
        showFirstLast &&
          arrow({
            key: "first",
            label: "Go to first page",
            icon: "chevronsLeft",
            target: 1,
            isAvailable: hasPrevious,
            rowEnd: "first",
            xstyle: styles.compactFirst,
          }),
        arrow({
          key: "previous",
          label:
            step > 1
              ? `Go back ${n(step)} ${pages(step)}`
              : "Go to previous page",
          icon: "chevronLeft",
          target: clamp(page - step),
          isAvailable: hasPrevious,
          rowEnd: showFirstLast ? undefined : "first",
        }),
        indicator(),
        arrow({
          key: "next",
          label:
            step > 1
              ? `Go forward ${n(step)} ${pages(step)}`
              : "Go to next page",
          icon: "chevronRight",
          target: clamp(page + step),
          isAvailable: hasNext,
          rowEnd: showFirstLast ? undefined : "last",
        }),
        showFirstLast &&
          arrow({
            key: "last",
            label: "Go to last page",
            icon: "chevronsRight",
            target: totalPages,
            isAvailable: hasNext,
            rowEnd: "last",
            xstyle: styles.compactLast,
          }),
      ),
    );
};

const belongsTo = (owner: string) =>
  ({ rule: "out-of-scope", reason: `Belongs to ${owner}.` }) as const;

export const PaginationOmittedProps = {
  changeAction: {
    rule: "react-runtime",
    reason:
      "An async handler run in a React transition; `onChange` sends a message and the caller's `update` runs its command.",
  },
  getPageHref: {
    rule: "out-of-scope",
    reason:
      "Link pages; every consumer pages by message, and the port's `Button` draws no link.",
  },
  as: belongsTo("`getPageHref`"),
  pageSizeOptions: {
    rule: "out-of-scope",
    reason: "The page-size selector; no consumer lets the reader choose one.",
  },
  onPageSizeChange: belongsTo("`pageSizeOptions`"),
  pageLabel: belongsTo("the `input` variant, which is not ported"),
} satisfies OmittedProps;
