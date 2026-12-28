import {
  type ColumnWidth,
  pixel,
  type TableProps as PortTableProps,
  proportional,
  type TableColumnAlign,
  type TableColumnFilter,
  type TableDensity,
  type TableDividers,
  type TableFilterState,
  type TableSortState,
} from "#astryx-effect/Table.ts";
import type { Case, Node } from "#parity/cases.ts";
import { LONG, W } from "#parity/shared/cases.ts";

export type TableCaseRow = Readonly<Record<string, string | number>>;

/**
 * A column as data: `cells`, when set, holds each row's cell as a node, in
 * row order, which each host draws as the column's `renderCell`.
 */
export interface TableCaseColumn {
  readonly key: string;
  readonly header?: string | undefined;
  readonly width?: ColumnWidth | undefined;
  readonly align?: TableColumnAlign | undefined;
  readonly cells?: readonly Node[] | undefined;
  readonly sortable?: boolean | undefined;
  readonly filter?: TableColumnFilter | undefined;
}

/**
 * With `sort`, the sortable columns' headings are sort controls; with
 * `filters`, the filtered columns' headings have filter controls; with
 * `selectedKeys`, the rows have checkboxes, keyed by their `id`, the rows in
 * `disabledIds` disabled and the rows in `unselectableIds` without one.
 */
type TableFeature =
  | "sortable"
  | "filtering"
  | "selection"
  | "groupedRows"
  | "tree"
  | "rowExpansion"
  | "rowIndex"
  | "rowStatus"
  | "rowPress"
  | "stickyColumns"
  | "virtualization"
  | "getRowXstyle"
  | "accessibility";

type TableProps = Omit<
  PortTableProps<never, TableCaseRow>,
  "xstyle" | "columns" | "emptyState" | "idKey" | "data" | TableFeature
> & {
  readonly data?: readonly TableCaseRow[] | undefined;
  readonly sort?: TableSortState | undefined;
  readonly isMultiSortEnabled?: boolean | undefined;
  readonly filters?: TableFilterState | undefined;
  readonly selectedKeys?: readonly string[] | undefined;
  readonly hasRowHighlight?: boolean | undefined;
  readonly columns?: readonly TableCaseColumn[] | undefined;
  readonly emptyState?: string | false | undefined;
  readonly disabledIds?: readonly string[] | undefined;
  readonly unselectableIds?: readonly string[] | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Table: {
      readonly props: TableProps;
      readonly children: readonly [];
    };
    readonly TableViewsCell: {
      readonly props: {
        readonly id: string;
        readonly page: string;
        readonly views: number;
        readonly max: number;
      };
      readonly children: readonly [];
    };
  }
}

const table = (props: TableProps): Node => ({
  component: "Table",
  props,
  children: [],
});

const PAGES: readonly TableCaseRow[] = [
  { id: "1", page: "/home", views: 8420, newUsers: "62.3%" },
  { id: "2", page: "/products", views: 6150, newUsers: "45.1%" },
  { id: "3", page: "/pricing", views: 4830, newUsers: "38.7%" },
];
const PAGE_COLUMNS: readonly TableCaseColumn[] = [
  { key: "page", header: "Page" },
  { key: "views", header: "Views" },
  { key: "newUsers", header: "New Users" },
];
const pages = (props: Partial<TableProps> = {}): Node =>
  table({ data: PAGES, columns: PAGE_COLUMNS, ...props });

const DENSITIES = [
  "compact",
  "balanced",
  "spacious",
] as const satisfies readonly TableDensity[];
const DIVIDERS = [
  "rows",
  "columns",
  "grid",
  "none",
] as const satisfies readonly TableDividers[];

const MAX_VIEWS = 8420;
/**
 * The dashboard template's Views cell: a bar over a supporting count. Its
 * own kind, since the port's bar, a kit component, takes the row's id as
 * its `key`, which the shared `ProgressBar` kind has no prop for.
 */
const viewsCell = (row: TableCaseRow): Node => ({
  component: "TableViewsCell",
  props: {
    id: String(row.id),
    page: String(row.page),
    views: Number(row.views),
    max: MAX_VIEWS,
  },
  children: [],
});

const SORT_COLUMNS: readonly TableCaseColumn[] = [
  { key: "page", header: "Page", sortable: true },
  { key: "views", header: "Views", sortable: true },
  { key: "newUsers", header: "New Users" },
];
const sorted = (props: Partial<TableProps> = {}): Node =>
  table({ data: PAGES, columns: SORT_COLUMNS, sort: [], ...props });

const FILTER_COLUMNS: readonly TableCaseColumn[] = [
  { key: "page", header: "Page", filter: { type: "string" } },
  { key: "views", header: "Views", filter: { type: "integer" } },
  { key: "newUsers", header: "New Users" },
];
const filtered = (props: Partial<TableProps> = {}): Node =>
  table({ data: PAGES, columns: FILTER_COLUMNS, filters: {}, ...props });

const selected = (props: Partial<TableProps> = {}): Node =>
  table({ data: PAGES, columns: PAGE_COLUMNS, selectedKeys: [], ...props });

const LONG_ROWS: readonly TableCaseRow[] = [
  { id: "1", name: "Ada", note: LONG },
  { id: "2", name: "Grace", note: "Short" },
];
const LONG_COLUMNS: readonly TableCaseColumn[] = [
  { key: "name", header: "Name", width: pixel(80) },
  { key: "note", header: "A heading too long to fit its column" },
];

export const cases: readonly Case[] = [
  ...DENSITIES.map((density) => ({
    id: `table-density-${density}`,
    width: W,
    node: pages({ density }),
  })),
  ...DIVIDERS.map((dividers) => ({
    id: `table-dividers-${dividers}`,
    width: W,
    node: pages({ dividers }),
  })),
  { id: "table-striped", width: W, node: pages({ isStriped: true }) },
  {
    id: "table-hover",
    width: W,
    node: pages({ hasHover: true }),
    state: { pseudo: "hover", target: "/products 6150 45.1%" },
  },
  {
    id: "table-striped-hover",
    width: W,
    node: pages({ isStriped: true, hasHover: true }),
    state: { pseudo: "hover", target: "/pricing 4830 38.7%" },
  },
  {
    id: "table-wrap",
    width: W,
    node: table({ data: LONG_ROWS, columns: LONG_COLUMNS }),
  },
  {
    id: "table-truncate",
    width: W,
    node: table({
      data: LONG_ROWS,
      columns: LONG_COLUMNS,
      textOverflow: "truncate",
    }),
  },
  {
    id: "table-vertical-align-top",
    width: W,
    node: table({
      data: LONG_ROWS,
      columns: LONG_COLUMNS,
      verticalAlign: "top",
    }),
  },
  {
    id: "table-vertical-align-bottom",
    width: W,
    node: table({
      data: LONG_ROWS,
      columns: LONG_COLUMNS,
      verticalAlign: "bottom",
    }),
  },
  {
    id: "table-align",
    width: W,
    node: table({
      data: PAGES,
      columns: [
        { key: "page", header: "Page" },
        { key: "views", header: "Views", align: "center" },
        { key: "newUsers", header: "New Users", align: "end" },
      ],
    }),
  },
  {
    id: "table-widths",
    width: 560,
    node: table({
      data: PAGES,
      columns: [
        { key: "page", header: "Page", width: pixel(160) },
        { key: "views", header: "Views", width: proportional(2) },
        { key: "newUsers", header: "New Users", width: proportional(1) },
      ],
    }),
  },
  {
    id: "table-min-width-scrolls",
    width: W,
    node: table({
      data: PAGES,
      columns: [
        { key: "page", header: "Page", width: pixel(160) },
        { key: "views", header: "Views", width: proportional(1) },
        { key: "newUsers", header: "New Users", width: pixel(120) },
      ],
    }),
  },
  {
    id: "table-generated-columns",
    width: W,
    node: table({ data: PAGES.map(({ id: _id, ...row }) => row) }),
  },
  {
    id: "table-empty",
    width: W,
    node: table({ data: [], columns: PAGE_COLUMNS }),
  },
  {
    id: "table-empty-custom",
    width: W,
    node: table({
      data: [],
      columns: PAGE_COLUMNS,
      emptyState: "No pages yet",
    }),
  },
  {
    id: "table-empty-none",
    width: W,
    node: table({ data: [], columns: PAGE_COLUMNS, emptyState: false }),
  },
  { id: "table-sort-unsorted", width: W, node: sorted() },
  {
    id: "table-sort-ascending",
    width: W,
    node: sorted({ sort: [{ sortKey: "views", direction: "ascending" }] }),
  },
  {
    id: "table-sort-descending",
    width: W,
    node: sorted({ sort: [{ sortKey: "views", direction: "descending" }] }),
  },
  // Forced hover lands on the heading's button; the indicator's full
  // opacity follows the header cell's own hover, which no forced state on a
  // control reaches, so this case holds the button's hover look alone.
  {
    id: "table-sort-hover",
    width: W,
    node: sorted(),
    state: { pseudo: "hover", target: "Views" },
  },
  {
    id: "table-sort-focus-visible",
    width: W,
    node: sorted({ sort: [{ sortKey: "page", direction: "ascending" }] }),
    state: { pseudo: "focus-visible", target: "Page" },
  },
  {
    id: "table-sort-align",
    width: W,
    node: table({
      data: PAGES,
      sort: [{ sortKey: "newUsers", direction: "descending" }],
      columns: [
        { key: "page", header: "Page", sortable: true },
        { key: "views", header: "Views", align: "center", sortable: true },
        {
          key: "newUsers",
          header: "New Users",
          align: "end",
          sortable: true,
        },
      ],
    }),
  },
  {
    id: "table-sort-truncate",
    width: W,
    node: table({
      data: LONG_ROWS,
      sort: [],
      textOverflow: "truncate",
      columns: LONG_COLUMNS.map((column) => ({ ...column, sortable: true })),
    }),
  },
  {
    id: "table-multi-sort",
    width: W,
    node: sorted({
      isMultiSortEnabled: true,
      sort: [
        { sortKey: "views", direction: "descending" },
        { sortKey: "page", direction: "ascending" },
      ],
    }),
  },
  {
    id: "table-multi-sort-one-key",
    width: W,
    node: sorted({
      isMultiSortEnabled: true,
      sort: [{ sortKey: "views", direction: "descending" }],
    }),
  },
  {
    id: "table-multi-sort-align",
    width: W,
    node: table({
      data: PAGES,
      isMultiSortEnabled: true,
      sort: [
        { sortKey: "newUsers", direction: "ascending" },
        { sortKey: "views", direction: "descending" },
        { sortKey: "page", direction: "ascending" },
      ],
      columns: [
        { key: "page", header: "Page", sortable: true },
        { key: "views", header: "Views", align: "center", sortable: true },
        {
          key: "newUsers",
          header: "New Users",
          align: "end",
          sortable: true,
        },
      ],
    }),
  },
  {
    id: "table-multi-sort-focus-visible",
    width: W,
    node: sorted({
      isMultiSortEnabled: true,
      sort: [
        { sortKey: "page", direction: "ascending" },
        { sortKey: "views", direction: "ascending" },
      ],
    }),
    state: { pseudo: "focus-visible", target: "Views" },
  },
  {
    id: "table-multi-sort-filter",
    width: W,
    node: table({
      data: PAGES,
      isMultiSortEnabled: true,
      sort: [
        { sortKey: "views", direction: "ascending" },
        { sortKey: "page", direction: "descending" },
      ],
      filters: { views: 6150 },
      columns: FILTER_COLUMNS.map((column) => ({ ...column, sortable: true })),
    }),
  },
  { id: "table-select-none", width: W, node: selected() },
  {
    id: "table-select-some",
    width: W,
    node: selected({ selectedKeys: ["2"] }),
  },
  {
    id: "table-select-all",
    width: W,
    node: selected({ selectedKeys: ["1", "2", "3"] }),
  },
  {
    id: "table-select-no-highlight",
    width: W,
    node: selected({ selectedKeys: ["1"], hasRowHighlight: false }),
  },
  {
    id: "table-select-disabled-unselectable",
    width: W,
    node: selected({
      selectedKeys: ["3"],
      disabledIds: ["3"],
      unselectableIds: ["1"],
    }),
  },
  {
    id: "table-select-striped-compact",
    width: W,
    node: selected({
      selectedKeys: ["1", "2"],
      isStriped: true,
      density: "compact",
      dividers: "grid",
    }),
  },
  {
    id: "table-select-focus-visible",
    width: W,
    node: selected({ selectedKeys: ["2"] }),
    state: { pseudo: "focus-visible", target: "Select all rows" },
  },
  {
    id: "table-select-sort-filter",
    width: 480,
    node: table({
      data: PAGES,
      selectedKeys: ["1"],
      isMultiSortEnabled: true,
      sort: [
        { sortKey: "views", direction: "ascending" },
        { sortKey: "page", direction: "descending" },
      ],
      filters: { page: "o" },
      columns: FILTER_COLUMNS.map((column) => ({ ...column, sortable: true })),
    }),
  },
  {
    id: "table-select-sort-filter-narrow",
    width: W,
    node: table({
      data: PAGES,
      selectedKeys: ["1"],
      isMultiSortEnabled: true,
      sort: [
        { sortKey: "views", direction: "ascending" },
        { sortKey: "page", direction: "descending" },
      ],
      filters: { page: "o" },
      columns: FILTER_COLUMNS.map((column) => ({ ...column, sortable: true })),
    }),
  },
  { id: "table-filter-inactive", width: W, node: filtered() },
  {
    id: "table-filter-active",
    width: W,
    node: filtered({ filters: { page: "pr", views: 4830 } }),
  },
  {
    id: "table-filter-focus-visible",
    width: W,
    node: filtered(),
    state: { pseudo: "focus-visible", target: "Filter Page" },
  },
  {
    id: "table-filter-sort",
    width: W,
    node: table({
      data: PAGES,
      sort: [{ sortKey: "page", direction: "ascending" }],
      filters: { page: "o" },
      columns: FILTER_COLUMNS.map((column) => ({ ...column, sortable: true })),
    }),
  },
  {
    id: "table-filter-align",
    width: W,
    node: table({
      data: PAGES,
      filters: {},
      columns: [
        { key: "page", header: "Page", filter: { type: "string" } },
        {
          key: "views",
          header: "Views",
          align: "center",
          filter: { type: "integer" },
        },
        {
          key: "newUsers",
          header: "New Users",
          align: "end",
          filter: { type: "string" },
        },
      ],
    }),
  },
  {
    id: "table-filter-truncate",
    width: W,
    node: table({
      data: LONG_ROWS,
      filters: {},
      textOverflow: "truncate",
      columns: LONG_COLUMNS.map((column) => ({
        ...column,
        filter: { type: "string" },
      })),
    }),
  },
  {
    id: "table-render-cell-in-card",
    width: 560,
    node: {
      component: "Card",
      props: {},
      children: [
        table({
          data: PAGES,
          density: "compact",
          dividers: "rows",
          hasHover: true,
          columns: [
            { key: "page", header: "Page", width: pixel(160) },
            {
              key: "views",
              header: "Views",
              width: proportional(1),
              cells: PAGES.map(viewsCell),
            },
            { key: "newUsers", header: "New Users", width: pixel(120) },
          ],
        }),
      ],
    },
  },
];
