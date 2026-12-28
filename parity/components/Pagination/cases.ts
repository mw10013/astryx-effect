import type { PaginationProps } from "#astryx-effect/Pagination.ts";
import type { Case, Node } from "#parity/cases.ts";
import {
  ringRoom,
  STATES,
  vstack,
  WHOLE_PIXEL_POPUP,
} from "#parity/shared/cases.ts";

type PaginationCaseProps = Omit<
  PaginationProps<never>,
  "onChange" | "onPageSizeChange" | "getPageHref" | "xstyle"
>;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Pagination: {
      readonly props: PaginationCaseProps;
      readonly children: readonly [];
    };
  }
}

const pagination = (props: PaginationCaseProps): Node => ({
  component: "Pagination",
  props,
  children: [],
});

const W = 480;

export const cases: readonly Case[] = [
  // Near the start, in the middle and near the end of a long run.
  ...[1, 5, 10].map((page) => ({
    id: `pagination-pages-${String(page)}-of-10`,
    width: W,
    node: pagination({ page, totalPages: 10 }),
  })),
  {
    id: "pagination-pages-all-fit",
    width: W,
    node: pagination({ page: 2, totalPages: 4 }),
  },
  {
    id: "pagination-pages-sibling-count-2",
    width: 560,
    node: pagination({ page: 10, totalPages: 20, siblingCount: 2 }),
  },
  {
    id: "pagination-pages-total-items",
    width: W,
    node: pagination({ page: 3, totalItems: 95, pageSize: 20 }),
  },
  {
    id: "pagination-pages-sm",
    width: W,
    node: pagination({ page: 5, totalPages: 10, size: "sm" }),
  },
  {
    id: "pagination-pages-disabled",
    width: W,
    node: pagination({ page: 5, totalPages: 10, isDisabled: true }),
  },
  {
    id: "pagination-count",
    width: W,
    node: pagination({
      page: 2,
      totalItems: 1250,
      pageSize: 25,
      variant: "count",
    }),
  },
  {
    id: "pagination-count-last-page",
    width: W,
    node: pagination({
      page: 5,
      totalItems: 95,
      pageSize: 20,
      variant: "count",
    }),
  },
  {
    id: "pagination-compact",
    width: W,
    node: pagination({ page: 3, totalPages: 12, variant: "compact" }),
  },
  {
    id: "pagination-compact-first-last",
    width: W,
    node: pagination({
      page: 3,
      totalPages: 12,
      variant: "compact",
      hasFirstLast: true,
    }),
  },
  {
    id: "pagination-compact-first-last-on-first-page",
    width: W,
    node: pagination({
      page: 1,
      totalPages: 12,
      variant: "compact",
      hasFirstLast: true,
      size: "sm",
    }),
  },
  // saas' directory and activity pages: a cursor with no total.
  {
    id: "pagination-none-has-more",
    width: W,
    node: pagination({
      page: 1,
      hasMore: true,
      pageSize: 25,
      variant: "none",
      label: "Users pages",
    }),
  },
  {
    id: "pagination-none-last-page",
    width: W,
    node: pagination({
      page: 3,
      hasMore: false,
      variant: "none",
      label: "Users pages",
    }),
  },
  {
    id: "pagination-step",
    width: W,
    node: pagination({ page: 6, totalPages: 20, step: 5, variant: "compact" }),
  },
  ...(["md", "sm"] as const).flatMap((size) => [
    {
      id: `pagination-dots-${size}`,
      width: W,
      node: pagination({ page: 2, totalPages: 5, variant: "dots", size }),
    },
    {
      id: `pagination-input-${size}`,
      width: W,
      node: pagination({ page: 3, totalPages: 12, variant: "input", size }),
    },
    {
      id: `pagination-page-sizes-${size}`,
      width: 560,
      node: pagination({
        page: 2,
        totalItems: 95,
        pageSize: 20,
        pageSizeOptions: [10, 20, 50],
        size,
      }),
    },
  ]),
  ...(["dots", "input"] as const).map((variant) => ({
    id: `pagination-${variant}-disabled`,
    width: W,
    node: pagination({ page: 2, totalPages: 5, variant, isDisabled: true }),
  })),
  // Keyboard focus opens Next's tooltip at once, so its case has room below
  // for it and waits for it.
  ...STATES.flatMap((pseudo) => [
    {
      id: `pagination-next-${pseudo}`,
      width: W,
      node:
        pseudo === "focus-visible"
          ? vstack(
              { padding: 2, paddingBlockEnd: 10, hAlign: "start" },
              pagination({ page: 2, totalPages: 4 }),
            )
          : ringRoom(pagination({ page: 2, totalPages: 4 })),
      state: {
        pseudo,
        target: "Go to next page",
        opensPopover: pseudo === "focus-visible",
      },
      ...(pseudo === "focus-visible" && { expectedDiff: WHOLE_PIXEL_POPUP }),
    },
    {
      id: `pagination-page-${pseudo}`,
      width: W,
      node: ringRoom(pagination({ page: 2, totalPages: 4 })),
      state: { pseudo, target: "Go to page 3" },
    },
  ]),
];
