/** What the page holds, what can happen on it, and the rows that follow. */

import {
  applyFilters,
  createPowerSearchConfig,
  PowerSearchFilter,
} from "astryx-effect/PowerSearch.ts";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as UiSchema from "effect/ui/UiSchema";

import {
  CUSTOMERS,
  formatDate,
  formatMoney,
  type Job,
  JOBS,
  NOW,
  PRIORITY_LABEL,
  STATUS_LABEL,
  TECHNICIANS,
} from "./jobs.ts";

export const PAGE_SIZE = 15;

export interface Choice<V extends string = string> {
  readonly value: V;
  readonly label: string;
}

const choicesOf = (
  labels: Readonly<Record<string, string>>,
): readonly Choice[] =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

const named = (names: readonly string[]): readonly Choice[] =>
  names.map((name) => ({ value: name, label: name }));

export const PRIORITY_CHOICES = choicesOf(PRIORITY_LABEL);

/** The fields the bar filters by any of several values. */
export const LIST_FILTERS = [
  { key: "status", label: "Status", choices: choicesOf(STATUS_LABEL) },
  { key: "customer", label: "Customer", choices: named(CUSTOMERS) },
  { key: "technician", label: "Technician", choices: named(TECHNICIANS) },
] as const;

/** The bar and the advanced search edit the same filters. */
export const { config: SEARCH } = createPowerSearchConfig(
  [
    { key: "summary", type: "string", label: "Summary" },
    ...LIST_FILTERS.map(({ key, label, choices }) => ({
      key,
      type: "enum" as const,
      label,
      enumValues: choices,
    })),
    {
      key: "priority",
      type: "enum",
      label: "Priority",
      enumValues: PRIORITY_CHOICES,
    },
    { key: "quoted", type: "number", label: "Quote" },
    { key: "scheduledOn", type: "date", label: "Scheduled" },
  ],
  "Jobs",
);

export const UPCOMING: PowerSearchFilter = {
  field: "scheduledOn",
  operator: "after",
  value: { type: "date_absolute", unixSeconds: Math.floor(NOW / 1000) },
};

const QUOTE_STEP = 100;
export const QUOTE = {
  min: 0,
  max: Math.ceil(Math.max(...JOBS.map(({ quoted }) => quoted)) / 500) * 500,
  step: QUOTE_STEP,
};

const Range = Schema.Struct({ low: Schema.Number, high: Schema.Number });
export type Range = typeof Range.Type;

export const FULL_RANGE: Range = { low: QUOTE.min, high: QUOTE.max };

const ColumnKey = Schema.Literals([
  "summary",
  "customer",
  "technician",
  "status",
  "priority",
  "scheduledAt",
  "quoted",
  "equipment",
  "address",
]);
export type ColumnKey = typeof ColumnKey.Type;

export const COLUMN_LABEL: Readonly<Record<ColumnKey, string>> = {
  summary: "Job",
  customer: "Customer",
  technician: "Technician",
  status: "Status",
  priority: "Priority",
  scheduledAt: "Scheduled",
  quoted: "Quote",
  equipment: "Equipment",
  address: "Address",
};

export const ALL_COLUMNS = ColumnKey.literals;
export const DEFAULT_COLUMNS: readonly ColumnKey[] = ALL_COLUMNS.slice(0, 7);

const Density = Schema.Literals(["compact", "balanced", "spacious"]);
export type Density = typeof Density.Type;
const PinnedCount = Schema.Literals(["none", "one", "two"]);
export type PinnedCount = typeof PinnedCount.Type;
const Grouping = Schema.Literals([
  "none",
  "status",
  "priority",
  "technician",
  "customer",
]);
export type Grouping = typeof Grouping.Type;

export const DENSITIES: readonly Choice<Density>[] = [
  { value: "compact", label: "Compact" },
  { value: "balanced", label: "Balanced" },
  { value: "spacious", label: "Spacious" },
];
export const PINNED_START: readonly Choice<PinnedCount>[] = [
  { value: "none", label: "None" },
  { value: "one", label: "First column" },
  { value: "two", label: "First two columns" },
];
export const PINNED_END: readonly Choice<PinnedCount>[] = [
  { value: "none", label: "None" },
  { value: "one", label: "Last column" },
  { value: "two", label: "Last two columns" },
];
export const GROUPINGS: readonly Choice<Grouping>[] = [
  { value: "none", label: "None" },
  { value: "status", label: "Status" },
  { value: "priority", label: "Priority" },
  { value: "technician", label: "Technician" },
  { value: "customer", label: "Customer" },
];

/** How the table draws its rows, which the view options edit. */
export const TableView = Schema.Struct({
  columns: Schema.Array(ColumnKey),
  density: Density,
  pinnedStart: PinnedCount,
  pinnedEnd: PinnedCount,
  grouping: Grouping,
});
export type TableView = typeof TableView.Type;

export const INITIAL_VIEW: TableView = {
  columns: DEFAULT_COLUMNS,
  density: "balanced",
  pinnedStart: "one",
  pinnedEnd: "none",
  grouping: "customer",
};

/** The whole screen under a name: its filters and its table view. */
export const SavedView = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  filters: Schema.Array(PowerSearchFilter),
  view: TableView,
});
export type SavedView = typeof SavedView.Type;

export const INITIAL_SAVED_VIEWS: readonly SavedView[] = [
  {
    id: "needs-dispatch",
    name: "Needs dispatch",
    filters: [
      {
        field: "status",
        operator: "is",
        value: { type: "enum", value: "scheduled" },
      },
    ],
    view: INITIAL_VIEW,
  },
  {
    id: "luis-jobs",
    name: "Luis's jobs",
    filters: [
      {
        field: "technician",
        operator: "is",
        value: { type: "enum", value: "Luis Camarena" },
      },
    ],
    view: {
      ...INITIAL_VIEW,
      columns: DEFAULT_COLUMNS.filter((key) => key !== "technician"),
      grouping: "status",
    },
  },
  {
    id: "high-value",
    name: "High value",
    filters: [
      {
        field: "quoted",
        operator: "greater_than_or_equal",
        value: { type: "integer", value: 1000 },
      },
    ],
    view: { ...INITIAL_VIEW, density: "compact", pinnedEnd: "one" },
  },
];

/** Open work: every status but Completed. */
export const INITIAL_FILTERS: readonly PowerSearchFilter[] = [
  {
    field: "status",
    operator: "is_any_of",
    value: {
      type: "enum_list",
      value: Object.keys(STATUS_LABEL).filter((key) => key !== "completed"),
    },
  },
];

const SortState = Schema.Array(
  Schema.Struct({
    sortKey: Schema.String,
    direction: Schema.Literals(["ascending", "descending"]),
  }),
);
export type SortState = typeof SortState.Type;

export const ViewSection = Schema.Literals([
  "columns",
  "density",
  "pinned",
  "grouping",
]);
export type ViewSection = typeof ViewSection.Type;

/**
 * What is open over the page. The quote filter opens from the bar, or from the
 * filters folded behind the bar's count.
 */
const Layer = Schema.Literals(["quote", "folded", "foldedQuote", "view"]);

export const Model = Schema.Struct({
  isCompact: Schema.Boolean,
  filters: Schema.Array(PowerSearchFilter),
  query: Schema.String,
  bar: Schema.Literals(["filters", "search", "views"]),
  layer: Schema.NullOr(Layer),
  /** The quote range under the thumbs until they are let go. */
  quoteDraft: Schema.NullOr(Range),
  foldedFilters: Schema.Array(Schema.String),
  view: TableView,
  viewSection: ViewSection,
  sort: SortState,
  collapsedGroups: Schema.Array(Schema.String),
  savedViews: Schema.Array(SavedView),
  activeViewId: Schema.NullOr(Schema.String),
  /** The name typed for a view to create, or for the active one. */
  viewForm: Schema.NullOr(
    Schema.Struct({
      kind: Schema.Literals(["create", "edit"]),
      name: Schema.String,
    }),
  ),
  createdViews: Schema.Number,
  selectedIds: Schema.Array(Schema.String),
  /** The job in the details, which a closing sheet still shows. */
  detailsId: Schema.NullOr(Schema.String),
  areDetailsOpen: Schema.Boolean,
  detailsWidth: Schema.Number,
  isFetching: Schema.Boolean,
  loadedCount: Schema.Number,
  isLoadingMore: Schema.Boolean,
});
export type Model = typeof Model.Type;

export const Message = UiSchema.TaggedEnum({
  ChangedSurface: { isCompact: Schema.Boolean },
  Searched: { query: Schema.String },
  FilteredField: {
    field: Schema.String,
    filter: Schema.NullOr(PowerSearchFilter),
  },
  Filtered: { filters: Schema.Array(PowerSearchFilter) },
  MovedQuote: { range: Range },
  CommittedQuote: { range: Range },
  PressedClearAll: {},
  FoldedFilters: { values: Schema.Array(Schema.String) },
  ShowedBar: { bar: Model.fields.bar },
  OpenedLayer: { layer: Schema.NullOr(Layer) },
  PickedSection: { section: ViewSection },
  ChangedView: { view: TableView },
  ToggledColumn: { column: ColumnKey },
  AppliedView: { id: Schema.NullOr(Schema.String) },
  OpenedViewForm: { kind: Schema.Literals(["create", "edit"]) },
  NamedView: { name: Schema.String },
  ClosedViewForm: {},
  SubmittedViewForm: {},
  PressedDeleteView: {},
  Sorted: { sort: SortState },
  ToggledGroups: { groups: Schema.Array(Schema.String) },
  Selected: { ids: Schema.Array(Schema.String) },
  PressedUnselectAll: {},
  OpenedJob: { id: Schema.String },
  ClosedJob: {},
  FocusedRow: { isFound: Schema.Boolean },
  ResizedDetails: { size: Schema.Number },
  RequestedMore: {},
  FinishedFetch: {},
  LoadedMore: {},
  PressedDemo: { body: Schema.String, id: Schema.String },
});
export type Message = typeof Message.Type;

const LABELS: Readonly<Record<string, string>> = {
  ...STATUS_LABEL,
  ...PRIORITY_LABEL,
};
const labelOf = (value: string) => LABELS[value] ?? value;

const OPERATOR_LABEL: Readonly<Record<string, string>> = {
  is_any_of: "is any of",
  is_none_of: "is none of",
  is_not: "is not",
  equals: "is",
  greater_than_or_equal: "≥",
  less_than_or_equal: "≤",
};

const valueText = ({ field, value }: PowerSearchFilter) => {
  if (value.type === "date_absolute")
    return formatDate(value.unixSeconds * 1000);
  if (!("value" in value)) return "";
  const held = value.value;
  if (typeof held === "number")
    return field === "quoted" ? formatMoney(held) : String(held);
  if (typeof held === "string") return labelOf(held);
  if (!Array.isArray(held)) return "";
  const [first, ...rest] = held.filter((item) => typeof item === "string");
  if (first === undefined) return "";
  return rest.length === 0
    ? labelOf(first)
    : `${labelOf(first)} +${String(rest.length)}`;
};

/** A filter in words, as in "Status is Overdue". */
export const filterText = (filter: PowerSearchFilter) => {
  const field =
    SEARCH.fields.find(({ key }) => key === filter.field)?.label ??
    filter.field;
  const operator =
    OPERATOR_LABEL[filter.operator] ?? filter.operator.replaceAll("_", " ");
  return [field, operator, valueText(filter)]
    .filter((part) => part !== "")
    .join(" ");
};

/** The values a field's own filter picks, whatever wrote it. */
export const pickedValues = (
  filters: readonly PowerSearchFilter[],
  field: string,
): readonly string[] => {
  const value = filters.find(
    (filter) =>
      filter.field === field &&
      (filter.operator === "is" || filter.operator === "is_any_of"),
  )?.value;
  if (value?.type === "enum") return [value.value];
  return value?.type === "enum_list" ? value.value : [];
};

const boundOf = (
  filters: readonly PowerSearchFilter[],
  operator: string,
): number | undefined => {
  const value = filters.find(
    (filter) => filter.field === "quoted" && filter.operator === operator,
  )?.value;
  return value?.type === "integer" || value?.type === "float"
    ? value.value
    : undefined;
};

export const quoteRange = (filters: readonly PowerSearchFilter[]): Range => ({
  low: boundOf(filters, "greater_than_or_equal") ?? QUOTE.min,
  high: boundOf(filters, "less_than_or_equal") ?? QUOTE.max,
});

export const quoteFilters = ({
  low,
  high,
}: Range): readonly PowerSearchFilter[] => {
  const bound = (operator: string, value: number): PowerSearchFilter => ({
    field: "quoted",
    operator,
    value: { type: "integer", value },
  });
  return [
    ...(low > QUOTE.min ? [bound("greater_than_or_equal", low)] : []),
    ...(high < QUOTE.max ? [bound("less_than_or_equal", high)] : []),
  ];
};

/** The heading a job's row goes under. */
export const groupOf = (job: Job, grouping: Grouping): string =>
  grouping === "none" ? "" : labelOf(job[grouping]);

export const GROUP_ORDER: Readonly<Record<Grouping, readonly string[]>> = {
  none: [],
  status: Object.values(STATUS_LABEL),
  priority: Object.values(PRIORITY_LABEL),
  technician: TECHNICIANS,
  customer: CUSTOMERS,
};

// By urgency: the labels' alphabet would put High before Urgent.
const RANK: Readonly<Record<string, readonly string[]>> = {
  priority: ["urgent", "high", "normal"],
  status: ["overdue", "on_hold", "in_progress", "scheduled", "completed"],
};

const compareBy = (key: string, a: Job, b: Job) => {
  if (!Schema.is(ColumnKey)(key)) return 0;
  const [one, other] = [a[key], b[key]];
  const rank = RANK[key];
  if (rank !== undefined)
    return rank.indexOf(String(one)) - rank.indexOf(String(other));
  return typeof one === "number" && typeof other === "number"
    ? one - other
    : String(one).localeCompare(String(other), "en");
};

/** The jobs that match, sorted group by group, then by the headings' sort. */
export const resultsOf = ({
  filters,
  query,
  sort,
  view: { grouping },
}: Pick<Model, "filters" | "query" | "sort" | "view">): readonly Job[] => {
  const needle = query.trim().toLowerCase();
  const order = GROUP_ORDER[grouping];
  return applyFilters(filters, JOBS)
    .filter(({ summary, customer, id }) =>
      [summary, customer, id].some((text) =>
        text.toLowerCase().includes(needle),
      ),
    )
    .toSorted((a, b) => {
      const byGroup =
        order.indexOf(groupOf(a, grouping)) -
        order.indexOf(groupOf(b, grouping));
      if (byGroup !== 0) return byGroup;
      for (const { sortKey, direction } of sort) {
        const compared = compareBy(sortKey, a, b);
        if (compared !== 0)
          return direction === "ascending" ? compared : -compared;
      }
      return 0;
    });
};

/** The rows loaded so far, on to the end of the group the last one is in. */
export const loadedRows = (
  results: readonly Job[],
  { loadedCount, view: { grouping } }: Pick<Model, "loadedCount" | "view">,
): readonly Job[] => {
  const last = results[loadedCount - 1];
  if (last === undefined || grouping === "none")
    return results.slice(0, loadedCount);
  const group = groupOf(last, grouping);
  const end = results.findIndex(
    (job, index) => index >= loadedCount && groupOf(job, grouping) !== group,
  );
  return end === -1 ? results : results.slice(0, end);
};

export const activeViewOf = ({
  savedViews,
  activeViewId,
}: Pick<Model, "savedViews" | "activeViewId">) =>
  Option.fromUndefinedOr(savedViews.find(({ id }) => id === activeViewId));
