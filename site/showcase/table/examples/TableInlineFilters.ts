import { createPowerSearchConfig } from "astryx-effect/PowerSearch.ts";
import {
  filterTableData,
  pixel,
  proportional,
  setTableFilter,
  Table,
  type TableColumn,
  TableFilterValue,
} from "astryx-effect/Table.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const STATUSES = [
  { value: "scheduled", label: "Scheduled" },
  { value: "overdue", label: "Overdue" },
  { value: "completed", label: "Completed" },
];

const { config } = createPowerSearchConfig(
  [
    { key: "summary", type: "string", label: "Summary" },
    { key: "status", type: "enum", label: "Status", enumValues: STATUSES },
    { key: "quote", type: "number", label: "Quote" },
    { key: "due", type: "date", label: "Due" },
  ],
  "Jobs",
);

const JOBS = [
  {
    id: "SJ-2148",
    summary: "No cooling, rooftop unit 3",
    status: "overdue",
    quote: 1850,
    due: DateTime.makeUnsafe("2026-03-04"),
  },
  {
    id: "SJ-2147",
    summary: "Quarterly preventive maintenance",
    status: "scheduled",
    quote: 420,
    due: DateTime.makeUnsafe("2026-03-12"),
  },
  {
    id: "SJ-2145",
    summary: "Boiler pilot fails to stay lit",
    status: "completed",
    quote: 310,
    due: DateTime.makeUnsafe("2026-02-27"),
  },
];
type Job = (typeof JOBS)[number];

const TableInlineFiltersMessage = UiSchema.TaggedEnum({
  ChangedFilter: {
    columnKey: Schema.String,
    value: Schema.NullOr(TableFilterValue),
  },
});
type TableInlineFiltersMessage = typeof TableInlineFiltersMessage.Type;

const COLUMNS: readonly TableColumn<Job, TableInlineFiltersMessage>[] = [
  {
    key: "summary",
    header: "Summary",
    width: proportional(1),
    filter: "summary",
  },
  {
    key: "status",
    header: "Status",
    width: pixel(180),
    filter: { field: "status", operator: "is_any_of" },
    renderCell: (job) =>
      STATUSES.find(({ value }) => value === job.status)?.label ?? "",
  },
  {
    key: "quote",
    header: "Quote over",
    width: pixel(170),
    filter: { field: "quote", operator: "greater_than" },
  },
  {
    key: "due",
    header: "Due after",
    width: pixel(210),
    filter: "due",
    renderCell: ({ due }) =>
      DateTime.formatUtc(due, { locale: "en-US", dateStyle: "medium" }),
  },
];

export const TableInlineFilters = Html.component({
  name: "TableInlineFilters",
  model: Schema.Struct({
    filters: Schema.Record(Schema.String, TableFilterValue),
  }),
  message: TableInlineFiltersMessage,
}).make({
  init: () => ({ filters: {} }),
  update: {
    ChangedFilter: ($, { columnKey, value }) =>
      $.evolve({
        filters: (filters) => setTableFilter(filters, columnKey, value),
      }),
  },
  view: (h, { filters }) =>
    Table(h, {
      "aria-label": "Jobs",
      data: filterTableData(JOBS, filters, COLUMNS, config),
      columns: COLUMNS,
      idKey: "id",
      filtering: {
        filters,
        variant: "inline",
        searchConfig: config,
        onFilterChange: (columnKey, value) =>
          TableInlineFiltersMessage.ChangedFilter({ columnKey, value }),
      },
    }),
});
