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
  type TableFilterVariant,
  type TableRowStatusMark,
  type TableSortState,
  type TableStickyColumns,
  type TableTreeIndent,
} from "#astryx-effect/Table.ts";
import type { Case, Node } from "#parity/cases.ts";
import { LONG, W } from "#parity/shared/cases.ts";

export type TableCaseRow = Readonly<
  Record<string, string | number | readonly TableCaseRow[]>
>;

export type TableCaseFilter = Extract<
  TableColumnFilter,
  { readonly type: string }
>;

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
  readonly filter?: TableCaseFilter | undefined;
}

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
  | "getRowRef"
  | "getContextMenuActions"
  | "columnResize"
  | "columnSettings"
  | "pagination"
  | "infiniteScroll"
  | "accessibility";

export interface TableCaseFeatures {
  readonly groups?:
    | {
        readonly by: string;
        readonly collapsed?: readonly string[] | undefined;
        readonly order?: readonly string[] | undefined;
        readonly hasCustomHeading?: boolean | undefined;
      }
    | undefined;
  readonly tree?:
    | {
        readonly expandedKeys: readonly string[];
        readonly indent?: TableTreeIndent | undefined;
        readonly treeColumnKey?: string | undefined;
        readonly hasExpandAllControl?: boolean | undefined;
      }
    | undefined;
  readonly expansion?:
    | {
        readonly expandedKeys: readonly string[];
        readonly panelVariant?: "transparent" | "muted" | undefined;
        readonly plainIds?: readonly string[] | undefined;
      }
    | undefined;
  readonly index?:
    | {
        readonly label?: string | undefined;
        readonly startFrom?: number | undefined;
      }
    | undefined;
  readonly status?: Readonly<Record<string, TableRowStatusMark>> | undefined;
  readonly sticky?: TableStickyColumns | undefined;
  readonly resizedWidths?: Readonly<Record<string, number>> | undefined;
  readonly pages?:
    | {
        readonly page: number;
        readonly pageSize: number;
        readonly totalItems: number;
        readonly position?: "below" | "above" | "both";
        readonly align?: "center" | "start" | "end";
      }
    | undefined;
  readonly loadMore?: { readonly isLoading: boolean } | undefined;
}

/**
 * With `sort`, the sortable columns' headings are sort controls; with
 * `filters`, the filtered columns' headings have filter controls; with
 * `selectedKeys`, the rows have checkboxes, keyed by their `id`, the rows in
 * `disabledIds` disabled and the rows in `unselectableIds` without one.
 */
type TableProps = Omit<
  PortTableProps<never, TableCaseRow>,
  "xstyle" | "columns" | "emptyState" | "idKey" | "data" | TableFeature
> &
  TableCaseFeatures & {
    readonly data?: readonly TableCaseRow[] | undefined;
    readonly sort?: TableSortState | undefined;
    readonly isMultiSortEnabled?: boolean | undefined;
    readonly filters?: TableFilterState | undefined;
    readonly filterVariant?: TableFilterVariant | undefined;
    readonly selectedKeys?: readonly string[] | undefined;
    readonly hasRowHighlight?: boolean | undefined;
    readonly columns?: readonly TableCaseColumn[] | undefined;
    readonly emptyState?: string | false | undefined;
    readonly disabledIds?: readonly string[] | undefined;
    readonly unselectableIds?: readonly string[] | undefined;
  };

export const textOf = (row: TableCaseRow, key: string) => {
  const value = row[key];
  return typeof value === "string" || typeof value === "number"
    ? String(value)
    : "";
};

export const isControlled = (props: TableProps) =>
  [
    props.sort,
    props.filters,
    props.selectedKeys,
    props.groups,
    props.tree,
    props.expansion,
    props.index,
    props.status,
    props.sticky,
    props.resizedWidths,
    props.pages,
    props.loadMore,
  ].some((feature) => feature !== undefined);

export interface ComposedCaseCell {
  readonly text: string;
  readonly colSpan?: number | undefined;
}
export type ComposedCaseRow = readonly ComposedCaseCell[];

type ComposedCaseProps = Pick<
  PortTableProps<never, TableCaseRow>,
  | "density"
  | "dividers"
  | "isStriped"
  | "hasHover"
  | "verticalAlign"
  | "textOverflow"
> & {
  readonly header: readonly ComposedCaseRow[];
  readonly body: readonly ComposedCaseRow[];
  readonly footer?: readonly ComposedCaseRow[] | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ComposedTable: {
      readonly props: ComposedCaseProps;
      readonly children: readonly [];
    };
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
    id: textOf(row, "id"),
    page: textOf(row, "page"),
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
const STATUS_OPTIONS = [
  { value: "live", label: "Live" },
  { value: "draft", label: "Draft" },
];
const KIND_COLUMNS: readonly TableCaseColumn[] = [
  { key: "page", header: "Page", filter: { type: "string" } },
  { key: "views", header: "Views", filter: { type: "integer" } },
  {
    key: "status",
    header: "Status",
    filter: { type: "enum", values: STATUS_OPTIONS },
  },
  {
    key: "stages",
    header: "Stages",
    filter: { type: "enum_list", values: STATUS_OPTIONS },
  },
  { key: "newUsers", header: "New Users" },
];
const MORE_KIND_COLUMNS: readonly TableCaseColumn[] = [
  { key: "day", header: "Day", filter: { type: "date_absolute" } },
  { key: "page", header: "Page" },
  { key: "hour", header: "Hour", filter: { type: "time" } },
  { key: "tags", header: "Tags", filter: { type: "string_list" } },
];
const KIND_FILTERS: TableFilterState = {
  page: "pr",
  views: 4830,
  status: "live",
  stages: ["live", "draft"],
};
const MORE_KIND_FILTERS: TableFilterState = {
  day: "2026-03-09",
  hour: "09:30",
  tags: ["red", "blue"],
};
const GROUPED_DIGITS = {
  reason:
    "The kit groups a number's digits, 4,830, where Astryx's input shows 4830",
  differences: ['text "4830": words, "4,830" in the port'],
} as const;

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

const PEOPLE: readonly TableCaseRow[] = [
  {
    id: "ada",
    name: "Ada Lovelace",
    team: "Research",
    seats: 4,
    region: "London",
    renews: "Mar 3",
    detail: "Runs the proofs reading group.",
  },
  {
    id: "grace",
    name: "Grace Hopper",
    team: "Compilers",
    seats: 12,
    region: "New York",
    renews: "Jun 21",
    detail: "Owns the language front end.",
  },
  {
    id: "alan",
    name: "Alan Turing",
    team: "Research",
    seats: 7,
    region: "Bletchley",
    renews: "Sep 9",
    detail: "On leave until the autumn.",
  },
  {
    id: "edsger",
    name: "Edsger Dijkstra",
    team: "Compilers",
    seats: 2,
    region: "Austin",
    renews: "Dec 1",
    detail: "Reviews every scheduler change.",
  },
];
const PEOPLE_COLUMNS: readonly TableCaseColumn[] = [
  { key: "name", header: "Name", width: proportional(2) },
  { key: "team", header: "Team", width: pixel(112) },
  { key: "seats", header: "Seats", width: pixel(72), align: "end" },
];
const WIDE_COLUMNS: readonly TableCaseColumn[] = [
  { key: "name", header: "Name", width: pixel(140), sortable: true },
  { key: "team", header: "Team", width: pixel(160), sortable: true },
  { key: "region", header: "Region", width: pixel(160), sortable: true },
  { key: "renews", header: "Renews", width: pixel(160), sortable: true },
  { key: "seats", header: "Seats", width: pixel(80), align: "end" },
];
/**
 * Astryx pads the last cell of a row that opens twice at its end, inside its
 * context menu's trigger too, which only end-aligned text shows.
 */
const PANEL_COLUMNS = [0, 2, 1].flatMap((index) => PEOPLE_COLUMNS[index] ?? []);
const people = (props: Partial<TableProps>): Node =>
  table({ data: PEOPLE, columns: PEOPLE_COLUMNS, ...props });
const pinned = (props: Partial<TableProps>): Node =>
  table({ data: PEOPLE, columns: WIDE_COLUMNS, sort: [], ...props });

const FILES: readonly TableCaseRow[] = [
  {
    id: "src",
    name: "src",
    size: "48 KB",
    area: "Code",
    children: [
      {
        id: "table",
        name: "table",
        size: "31 KB",
        area: "Code",
        children: [
          { id: "rows", name: "rows.ts", size: "9 KB", area: "Code" },
          { id: "cells", name: "cells.ts", size: "22 KB", area: "Code" },
        ],
      },
      { id: "index", name: "index.ts", size: "1 KB", area: "Code" },
    ],
  },
  {
    id: "docs",
    name: "docs",
    size: "12 KB",
    area: "Writing",
    children: [
      { id: "guide", name: "guide.md", size: "12 KB", area: "Writing" },
    ],
  },
  { id: "license", name: "LICENSE", size: "1 KB", area: "Writing" },
];
const FILE_COLUMNS: readonly TableCaseColumn[] = [
  { key: "name", header: "Name", width: proportional(2) },
  { key: "size", header: "Size", width: pixel(96), align: "end" },
];
const files = (
  tree: Partial<NonNullable<TableCaseFeatures["tree"]>> = {},
  props: Partial<TableProps> = {},
): Node =>
  table({
    data: FILES,
    columns: FILE_COLUMNS,
    tree: { expandedKeys: ["src", "table"], ...tree },
    ...props,
  });

const STATUS_ICONS: NonNullable<TableCaseFeatures["status"]> = {
  ada: { status: "success", label: "Active" },
  grace: { status: "warning", label: "Payment due" },
  alan: { status: "error", label: "Suspended" },
};
const STATUS_DOTS: NonNullable<TableCaseFeatures["status"]> = {
  ada: { color: "accent", label: "New" },
  grace: { color: "yellow", label: "Trial" },
  alan: { color: "rebeccapurple", label: "Partner" },
};
const STATUS_COLOR_ICONS: NonNullable<TableCaseFeatures["status"]> = {
  ada: { color: "blue", icon: "info", label: "Note" },
  grace: { color: "orange", icon: "calendar", label: "Renews soon" },
  alan: { color: "rebeccapurple", icon: "clock", label: "On leave" },
};

const RESIZE_COLUMNS: readonly TableCaseColumn[] = [
  { key: "name", header: "Name", width: pixel(140) },
  { key: "team", header: "Team", width: pixel(120) },
  { key: "score", header: "Score", width: pixel(100), align: "end" },
];
const resizable = (props: Partial<TableProps> = {}): Node =>
  people({ columns: RESIZE_COLUMNS, resizedWidths: {}, ...props });
const PAGE = { page: 2, pageSize: 3, totalItems: 12 } as const;

const pagingCases: readonly Case[] = [
  { id: "table-resize", width: 480, node: resizable() },
  {
    id: "table-resize-widths",
    width: 480,
    node: resizable({ resizedWidths: { name: 200, team: 90, score: 190 } }),
  },
  {
    id: "table-resize-shares",
    width: 480,
    node: resizable({
      columns: RESIZE_COLUMNS.map((column) => ({
        ...column,
        width: proportional(1),
      })),
      dividers: "grid",
    }),
  },
  {
    id: "table-resize-sortable-sticky",
    width: 320,
    node: resizable({
      columns: RESIZE_COLUMNS.map((column) => ({ ...column, sortable: true })),
      sort: [{ sortKey: "name", direction: "ascending" }],
      sticky: { startKeys: ["name"] },
    }),
  },
  {
    id: "table-resize-focus-visible",
    width: 480,
    node: resizable(),
    state: { pseudo: "focus-visible", target: "Resize column Name" },
  },
  {
    id: "table-resize-hover",
    width: 480,
    node: resizable(),
    state: { pseudo: "hover", target: "Resize column Name" },
    expectedDiff: {
      reason:
        "Astryx puts a handle on the table's own end edge too, which moves nothing; the port has one only between columns",
      differences: ["line of table-header-cell ::after: only Astryx draws it"],
    },
  },
  { id: "table-pages", width: 480, node: people({ pages: PAGE }) },
  ...(["start", "end"] as const).map((align) => ({
    id: `table-pages-${align}`,
    width: 480,
    node: people({ pages: { ...PAGE, align } }),
  })),
  ...(["above", "both"] as const).map((position) => ({
    id: `table-pages-${position}`,
    width: 480,
    node: people({ pages: { ...PAGE, position } }),
  })),
  ...[false, true].map((isLoading) => ({
    id: `table-load-more${isLoading ? "-loading" : ""}`,
    width: 480,
    node: people({ loadMore: { isLoading } }),
  })),
];

const featureCases: readonly Case[] = [
  { id: "table-groups", width: 420, node: people({ groups: { by: "team" } }) },
  {
    id: "table-groups-collapsed",
    width: 420,
    node: people({
      groups: {
        by: "team",
        collapsed: ["Research"],
        order: ["Compilers", "Research"],
      },
    }),
  },
  {
    id: "table-groups-all-collapsed",
    width: 420,
    node: people({
      groups: { by: "team", collapsed: ["Compilers", "Research"] },
    }),
  },
  {
    id: "table-groups-custom-heading",
    width: 420,
    node: people({ groups: { by: "team", hasCustomHeading: true } }),
  },
  {
    id: "table-groups-striped-grid-compact",
    width: 420,
    node: people({
      groups: { by: "team" },
      isStriped: true,
      dividers: "grid",
      density: "compact",
    }),
  },
  {
    id: "table-groups-selection-index-status",
    width: 480,
    node: people({
      // In group order: the port numbers rows as they show, Astryx as given.
      data: PEOPLE.toSorted((a, b) =>
        textOf(b, "team").localeCompare(textOf(a, "team")),
      ),
      groups: { by: "team" },
      selectedKeys: ["grace"],
      index: {},
      status: STATUS_ICONS,
    }),
  },
  {
    id: "table-groups-focus-visible",
    width: 420,
    node: people({ groups: { by: "team" } }),
    state: { pseudo: "focus-visible", target: "Collapse group Compilers" },
  },
  {
    id: "table-groups-hover",
    width: 420,
    node: people({ groups: { by: "team" }, hasHover: true }),
    state: { pseudo: "hover", target: "Collapse group Research" },
  },
  { id: "table-tree-closed", width: W, node: files({ expandedKeys: [] }) },
  ...(["sm", "md", "lg"] as const).map((indent) => ({
    id: `table-tree-indent-${indent}`,
    width: W,
    node: files({ indent }),
  })),
  ...DENSITIES.map((density) => ({
    id: `table-tree-density-${density}`,
    width: W,
    node: files({}, { density }),
  })),
  {
    id: "table-tree-expand-all",
    width: W,
    node: files({ hasExpandAllControl: true }),
  },
  {
    id: "table-tree-expand-all-open",
    width: W,
    node: files({
      hasExpandAllControl: true,
      expandedKeys: ["src", "table", "docs"],
    }),
  },
  {
    id: "table-tree-expand-all-sortable",
    width: W,
    node: files(
      { hasExpandAllControl: true },
      {
        sort: [{ sortKey: "name", direction: "ascending" }],
        columns: FILE_COLUMNS.map((column) => ({ ...column, sortable: true })),
      },
    ),
  },
  {
    id: "table-tree-second-column",
    width: W,
    node: files(
      { treeColumnKey: "name" },
      { columns: FILE_COLUMNS.toReversed() },
    ),
  },
  {
    id: "table-tree-truncate",
    width: 200,
    node: files(
      {},
      {
        textOverflow: "truncate",
        data: [
          {
            id: "src",
            name: LONG,
            size: "48 KB",
            children: [{ id: "a", name: LONG, size: "4 KB" }],
          },
        ],
      },
    ),
    expectedDiff: {
      reason:
        "Astryx clips a tree column's long text with no sign of it; the port ends it with an ellipsis, as in every other column",
      differences: [
        'text "A long line of text that runs well past ": size',
        'text "A long line of text that runs well past ": size',
      ],
    },
  },
  {
    id: "table-tree-focus-visible",
    width: W,
    node: files({}, { data: FILES.slice(1), density: "compact" }),
    state: { pseudo: "focus-visible", target: "Expand row" },
  },
  {
    id: "table-tree-hover",
    width: W,
    node: files({}, { data: FILES.slice(1), hasHover: true }),
    state: { pseudo: "hover", target: "Expand row" },
  },
  {
    id: "table-expansion-closed",
    width: 420,
    node: people({
      columns: PANEL_COLUMNS,
      expansion: { expandedKeys: [], plainIds: ["alan"] },
    }),
  },
  ...DENSITIES.map((density) => ({
    id: `table-expansion-density-${density}`,
    width: 420,
    node: people({
      columns: PANEL_COLUMNS,
      expansion: { expandedKeys: ["ada"] },
      density,
    }),
    ...(density === "spacious" && {
      expectedDiff: {
        reason:
          'Astryx pads the last cell more, as in `table-expansion-end-aligned`. With the Mac\'s fonts that breaks "Compilers" onto a second line, and the rows below move down',
        differences: [
          'text "Compiler": words, "Compilers" in the port',
          'text "Compiler": words, "Compilers" in the port',
          'text "s": only Astryx draws it',
          'text "s": only Astryx draws it',
          "drawing in icon path: only Astryx draws it",
          "drawing in icon path: only Astryx draws it",
          "drawing in icon path: only the port draws it",
          "drawing in icon path: only the port draws it",
          "line of table-cell and more: place",
          "drawing in icon path and more: place",
          'text "Edsger Dijkstra" and more: place',
        ],
        on: "darwin" as const,
      },
    }),
  })),
  ...DIVIDERS.map((dividers) => ({
    id: `table-expansion-dividers-${dividers}`,
    width: 420,
    node: people({
      columns: PANEL_COLUMNS,
      expansion: { expandedKeys: ["grace", "edsger"], panelVariant: "muted" },
      dividers,
    }),
  })),
  {
    id: "table-expansion-end-aligned",
    width: 420,
    node: people({ expansion: { expandedKeys: ["grace"] } }),
    expectedDiff: {
      reason:
        "Astryx pads the last cell of a row that opens twice, so its text leaves the heading's edge; the port keeps the two in line",
      differences: ['text "4" and more: place'],
    },
  },
  {
    id: "table-expansion-striped",
    width: 420,
    node: people({
      columns: PANEL_COLUMNS,
      expansion: { expandedKeys: ["ada", "grace"] },
      isStriped: true,
    }),
  },
  {
    id: "table-expansion-selection",
    width: 420,
    node: people({
      columns: PANEL_COLUMNS,
      expansion: { expandedKeys: ["grace"] },
      selectedKeys: ["grace"],
    }),
  },
  {
    id: "table-expansion-focus-visible",
    width: 420,
    node: people({
      columns: PANEL_COLUMNS,
      expansion: { expandedKeys: ["ada", "grace", "edsger"] },
    }),
    state: { pseudo: "focus-visible", target: "Expand row" },
  },
  {
    id: "table-expansion-hover",
    width: 420,
    node: people({
      columns: PANEL_COLUMNS,
      expansion: { expandedKeys: ["ada", "grace", "edsger"] },
      hasHover: true,
    }),
    state: { pseudo: "hover", target: "Expand row" },
  },
  ...DENSITIES.map((density) => ({
    id: `table-row-index-${density}`,
    width: 420,
    node: people({ index: {}, density }),
  })),
  {
    id: "table-row-index-label-start",
    width: 420,
    node: people({ index: { label: "No.", startFrom: 98 } }),
  },
  {
    id: "table-row-status-icons",
    width: 420,
    node: people({ status: STATUS_ICONS }),
  },
  {
    id: "table-row-status-dots",
    width: 420,
    node: people({ status: STATUS_DOTS }),
  },
  {
    id: "table-row-status-color-icons",
    width: 420,
    node: people({ status: STATUS_COLOR_ICONS, density: "compact" }),
  },
  {
    id: "table-sticky-start",
    width: W,
    node: pinned({ sticky: { startKeys: ["name"] } }),
  },
  {
    id: "table-sticky-end",
    width: W,
    node: pinned({ sticky: { endKeys: ["seats"] } }),
  },
  // Focus on a heading's Sort button scrolls it into view, so the columns run
  // under the pinned ones and the edges draw their shadows.
  {
    id: "table-sticky-start-scrolled",
    width: W,
    node: pinned({ sticky: { startKeys: ["name"] } }),
    state: { pseudo: "focus-visible", target: "Renews" },
  },
  {
    id: "table-sticky-both-scrolled",
    width: 420,
    node: pinned({
      sticky: { startKeys: ["name"], endKeys: ["seats"] },
      isStriped: true,
      dividers: "grid",
    }),
    state: { pseudo: "focus-visible", target: "Renews" },
  },
  {
    id: "table-sticky-dividers-none",
    width: W,
    node: pinned({ sticky: { startKeys: ["name"] }, dividers: "none" }),
    state: { pseudo: "focus-visible", target: "Renews" },
  },
  {
    id: "table-sticky-two-start",
    width: 420,
    node: pinned({ sticky: { startKeys: ["name", "team"] } }),
    state: { pseudo: "focus-visible", target: "Renews" },
  },
  {
    id: "table-sticky-selection",
    width: W,
    node: pinned({
      sticky: { startKeys: ["name"] },
      selectedKeys: ["grace", "alan"],
      isStriped: true,
    }),
    state: { pseudo: "focus-visible", target: "Renews" },
  },
  {
    id: "table-sticky-hover",
    width: W,
    node: pinned({
      sticky: { startKeys: ["name"] },
      hasHover: true,
      isStriped: true,
    }),
    state: {
      pseudo: "hover",
      target: "Alan Turing Research Bletchley Sep 9 7",
    },
  },
  {
    id: "table-sticky-status-index-selection",
    width: 420,
    node: pinned({
      sticky: { startKeys: ["name"] },
      status: STATUS_ICONS,
      index: {},
      selectedKeys: ["grace"],
      density: "compact",
    }),
    state: { pseudo: "focus-visible", target: "Renews" },
  },
  {
    id: "table-sticky-expansion",
    width: W,
    node: pinned({
      columns: WIDE_COLUMNS.map((column) => ({ ...column, align: "start" })),
      sticky: { startKeys: ["name"] },
      expansion: { expandedKeys: ["grace"], panelVariant: "muted" },
    }),
    state: { pseudo: "focus-visible", target: "Renews" },
  },
  {
    id: "table-sticky-groups",
    width: W,
    node: pinned({ sticky: { startKeys: ["name"] }, groups: { by: "team" } }),
    state: { pseudo: "focus-visible", target: "Renews" },
  },
  {
    id: "table-groups-tree-selection-sticky",
    width: W,
    node: table({
      data: FILES,
      columns: [
        { key: "name", header: "Name", width: pixel(200), sortable: true },
        { key: "area", header: "Area", width: pixel(160), sortable: true },
        { key: "size", header: "Size", width: pixel(120), align: "end" },
      ],
      sort: [],
      groups: { by: "area", hasCustomHeading: true },
      tree: { expandedKeys: ["src", "table"] },
      selectedKeys: ["table", "license"],
      sticky: { startKeys: ["name"] },
      isStriped: true,
    }),
    state: { pseudo: "focus-visible", target: "Area" },
  },
  {
    id: "table-tree-selection-index-status",
    width: 420,
    node: files(
      {},
      {
        index: {},
        selectedKeys: ["rows"],
        status: { table: { status: "warning", label: "Large" } },
        dividers: "grid",
      },
    ),
  },
];

const cells = (...texts: readonly string[]): ComposedCaseRow =>
  texts.map((text) => ({ text }));
const composed = (props: Partial<ComposedCaseProps> = {}): Node => ({
  component: "ComposedTable",
  props: {
    header: [cells("Item", "Hours", "Amount")],
    body: [
      cells("Discovery workshop", "8", "$1,600.00"),
      cells("Design system audit", "12", "$2,400.00"),
      cells("Onboarding prototype", "20", "$4,000.00"),
      cells("Usability sessions", "6", "$1,200.00"),
    ],
    footer: [
      [{ text: "Subtotal", colSpan: 2 }, { text: "$9,200.00" }],
      [{ text: "Total", colSpan: 2 }, { text: "$9,936.00" }],
    ],
    ...props,
  },
  children: [],
});

const composedCases: readonly Case[] = [
  ...DENSITIES.map((density) => ({
    id: `table-composed-density-${density}`,
    width: 420,
    node: composed({ density }),
  })),
  ...DIVIDERS.map((dividers) => ({
    id: `table-composed-dividers-${dividers}`,
    width: 420,
    node: composed({ dividers }),
  })),
  {
    id: "table-composed-striped",
    width: 420,
    node: composed({ isStriped: true }),
  },
  {
    id: "table-composed-hover",
    width: 420,
    node: composed({ isStriped: true, hasHover: true }),
    state: { pseudo: "hover", target: "Design system audit 12 $2,400.00" },
  },
  {
    id: "table-composed-hover-off",
    width: 420,
    node: composed(),
    state: { pseudo: "hover", target: "Design system audit 12 $2,400.00" },
  },
  {
    id: "table-composed-header-hover",
    width: 420,
    node: composed({ isStriped: true, hasHover: true }),
    state: { pseudo: "hover", target: "Item Hours Amount" },
  },
  {
    id: "table-composed-two-header-rows",
    width: 420,
    node: composed({
      header: [
        [{ text: "Work" }, { text: "Billing", colSpan: 2 }],
        cells("Item", "Hours", "Amount"),
      ],
      footer: undefined,
      dividers: "grid",
      isStriped: true,
    }),
  },
  { id: "table-composed-narrow", width: 180, node: composed() },
  {
    id: "table-composed-truncate",
    width: 240,
    node: composed({
      body: [cells(LONG, "8", "$1,600.00")],
      textOverflow: "truncate",
      verticalAlign: "top",
    }),
  },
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
  ...(["inline", "inline-compact"] as const).flatMap((filterVariant) => [
    {
      id: `table-filter-${filterVariant}`,
      width: 900,
      node: filtered({ filterVariant, columns: KIND_COLUMNS }),
    },
    {
      id: `table-filter-${filterVariant}-more`,
      width: 900,
      node: filtered({ filterVariant, columns: MORE_KIND_COLUMNS }),
    },
  ]),
  {
    id: "table-filter-inline-active",
    width: 900,
    node: filtered({
      filterVariant: "inline",
      columns: KIND_COLUMNS,
      filters: KIND_FILTERS,
    }),
    expectedDiff: GROUPED_DIGITS,
  },
  {
    id: "table-filter-inline-more-active",
    width: 900,
    node: filtered({
      filterVariant: "inline",
      columns: MORE_KIND_COLUMNS,
      filters: MORE_KIND_FILTERS,
    }),
    expectedDiff: {
      reason:
        "The kit's DateField shows the locale's numeric date, 03/09/2026, where Astryx's field shows its long format, March 9, 2026",
      differences: ['text "March 9, 2026": words, "03/09/2026" in the port'],
    },
  },
  {
    id: "table-filter-inline-sort",
    width: 560,
    node: filtered({
      filterVariant: "inline",
      sort: [{ sortKey: "page", direction: "ascending" }],
      columns: FILTER_COLUMNS.map((column) => ({ ...column, sortable: true })),
    }),
  },
  {
    id: "table-filter-inline-none",
    width: W,
    node: filtered({
      filterVariant: "inline-compact",
      columns: PAGE_COLUMNS,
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
  ...featureCases,
  ...pagingCases,
  ...composedCases,
];
