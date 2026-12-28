// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Pagination`, with the look and the English strings of Astryx
 * 0.7.35 `Pagination/Pagination.tsx`.
 *
 * No kit module paginates. Each control is the kit's `Button`, as
 * `effect/ui/kit/Button` documents it, and sends `onChange` with the page it
 * goes to; the caller holds the page. A page change is announced. The parts
 * are keyed by `label`, so two paginations under one parent need different
 * labels.
 *
 * `dots` is the kit's `RadioGroup`, and `input` the kit's `NumberField`,
 * which takes no page out of range, so Astryx's entry error never arises.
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
import { PageBox, pageDots, PageNews } from "./paginationParts.ts";
import { Selector } from "./Selector.ts";
import { Text } from "./Text.ts";
import { Tooltip } from "./Tooltip.ts";

/** What sits between previous and next. */
export type PaginationVariant =
  | "pages"
  | "count"
  | "compact"
  | "dots"
  | "input"
  | "none";

export type PaginationSize = "sm" | "md";

// Copied from Astryx 0.7.35 `Pagination/Pagination.tsx`.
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
  pageSizeSelector: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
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
  /**
   * A page's URL, which makes the numbers and the arrows links to it. A press
   * that stays in this tab sends `onChange` too, for state the URL does not
   * hold. `pageSize` comes along when the caller set one.
   */
  readonly getPageHref?:
    | ((page: number, pageSize?: number) => string)
    | undefined;
  /** Items per page, 10 by default. */
  readonly pageSize?: number | undefined;
  /** The page sizes to choose from, in a select before the controls. */
  readonly pageSizeOptions?: readonly number[] | undefined;
  /**
   * The message a choice of page size sends. Astryx also calls `onChange(1)`;
   * here the caller's update goes to page 1 itself.
   */
  readonly onPageSizeChange?: ((pageSize: number) => M) | undefined;
  /** `pages` by default. */
  readonly variant?: PaginationVariant | undefined;
  /** The word before the box in `input`, "Page" by default. */
  readonly pageLabel?: string | undefined;
  /**
   * First and last buttons beside previous and next, with a known page count:
   * on by default in `input`, off in `compact`, never in the rest.
   */
  readonly hasFirstLast?: boolean | undefined;
  /** Pages previous and next move, 1 by default. */
  readonly step?: number | undefined;
  /** Page buttons on each side of the current one in `pages`, 1 by default. */
  readonly siblingCount?: number | undefined;
  /** `md` by default. */
  readonly size?: PaginationSize | undefined;
  readonly isDisabled?: boolean | undefined;
  /** `false` leaves the page change to another pagination of the same pages. */
  readonly isAnnounced?: boolean | undefined;
  /** The navigation landmark's name, `Pagination` by default. */
  readonly label?: string | undefined;
  /** StyleX styles merged after the landmark's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

const PAGE_SIZE_SELECTOR_WIDTH = 80;

type PageSlot = number | "...";

/**
 * The pages `pages` draws, with `"..."` for each run left out: the first,
 * the last, and `siblingCount` on each side of the current page.
 * Copied from Astryx 0.7.35 `Pagination/Pagination.tsx`.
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
    totalPages !== undefined &&
    (variant === "input"
      ? props.hasFirstLast !== false
      : variant === "compact" && props.hasFirstLast === true);
  const pageSizes = props.pageSizeOptions ?? [];
  const hasPageSizes = pageSizes.length > 0;
  const hrefOf = (target: number) =>
    props.getPageHref?.(
      target,
      props.pageSize === undefined && !hasPageSizes ? undefined : pageSize,
    );
  /** A click that opens the link elsewhere changes no page here. */
  const goHere = (target: number) => (press: Html.PointerPayload) =>
    press.ctrl || press.meta || press.shift || press.alt || press.button !== 0
      ? undefined
      : props.onChange(target);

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
    const { target } = options;
    const href = hrefOf(target);
    const look = {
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
    } as const;
    const marks = {
      first: options.rowEnd === "first" ? "first" : undefined,
      last: options.rowEnd === "last" ? "last" : undefined,
    };
    return Tooltip(h, {
      key: `pagination-${label}-${options.key}`,
      content: options.label,
      props: { disabled },
      view: ({ trigger }) => {
        if (href === undefined)
          return withThemeProps(
            Button(h, {
              ...look,
              tooltip: trigger,
              props: { disabled, focusableWhenDisabled: true },
              onPress: props.onChange(target),
            }),
            "pagination-item",
            marks,
          );
        const link = withThemeProps(
          Button(h, { ...look, href, tooltip: trigger }),
          "pagination-item",
          marks,
        );
        // Still the same link at the last page, so it keeps the focus.
        return disabled
          ? link
              .attr("href", undefined)
              .attr("role", "link")
              .attr("aria-disabled", "true")
              .attr("tabindex", "0")
          : link.on("click", goHere(target));
      },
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
          const href = hrefOf(item);
          const look = {
            variant: "ghost",
            size,
            xstyle: isActive ? styles.activePage : undefined,
          } as const;
          const marks = { selected: isActive ? "selected" : undefined };
          const current = isActive ? "page" : undefined;
          const key = `page-${String(item)}`;
          return href === undefined || isDisabled
            ? withThemeProps(
                buttonWithContent(
                  h,
                  {
                    ...look,
                    label: name,
                    props: { disabled: isDisabled },
                    onPress: props.onChange(item),
                  },
                  String(item),
                ),
                "pagination-item",
                marks,
              )
                .attr("aria-current", current)
                .key(key)
            : withThemeProps(
                Button(h, { ...look, label: String(item), href }),
                "pagination-item",
                marks,
              )
                .attr("aria-label", name)
                .attr("aria-current", current)
                .on("click", goHere(item))
                .key(key);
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
      case "dots": {
        return totalPages === undefined
          ? null
          : pageDots(h, {
              key: `pagination-${label}-dots`,
              page,
              totalPages,
              size,
              isDisabled,
              onChange: props.onChange,
            });
      }
      case "input": {
        return PageBox(h, {
          key: `pagination-${label}-box`,
          props: {
            page,
            totalPages: totalPages ?? null,
            label: props.pageLabel ?? "Page",
            size,
            isDisabled,
          },
          onEmit: { WentToPage: (event) => props.onChange(event.page) },
        });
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
      hasPageSizes &&
        withStyleX(elementOf(h, "div"), styles.pageSizeSelector).children(
          Selector(h, {
            key: `pagination-${label}-size`,
            label: "Items per page",
            isLabelHidden: true,
            size,
            width: PAGE_SIZE_SELECTOR_WIDTH,
            props: {
              value: String(pageSize),
              items: pageSizes.map((option) => ({
                value: String(option),
                label: String(option),
              })),
              disabled: isDisabled,
            },
            onEmit: {
              Picked: ({ value }) => props.onPageSizeChange?.(Number(value)),
            },
          }),
        ),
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
            xstyle: variant === "compact" ? styles.compactFirst : undefined,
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
            xstyle: variant === "compact" ? styles.compactLast : undefined,
          }),
      ),
      props.isAnnounced !== false &&
        PageNews(h, {
          key: `pagination-${label}-news`,
          props: {
            text:
              totalPages === undefined
                ? `Page ${n(page)}`
                : `Page ${n(page)} of ${n(totalPages)}`,
          },
        }),
    );
};

export const PaginationOmittedProps = {
  changeAction: {
    rule: "react-runtime",
    reason:
      "An async handler run in a React transition; `onChange` sends a message and the caller's `update` runs its command.",
  },
  as: {
    rule: "react-runtime",
    reason: "A link component; the router follows the plain links drawn here.",
  },
} satisfies OmittedProps;
