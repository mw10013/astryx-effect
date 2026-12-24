import { Button } from "astryx-effect/Button.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
import {
  filterTableData,
  pixel,
  proportional,
  setTableFilter,
  Table,
  type TableColumn,
  TableFilterValue,
} from "astryx-effect/Table.ts";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as UiSchema from "effect/ui/UiSchema";

interface Job {
  readonly id: string;
  readonly summary: string;
  readonly status: "scheduled" | "in_progress" | "overdue" | "completed";
  readonly technician: string;
  readonly visits: number;
}

const JOBS: readonly Job[] = [
  {
    id: "SJ-2148",
    summary: "No cooling, rooftop unit 3",
    status: "in_progress",
    technician: "Luis Camarena",
    visits: 2,
  },
  {
    id: "SJ-2147",
    summary: "Quarterly preventive maintenance",
    status: "scheduled",
    technician: "Dana Whitfield",
    visits: 1,
  },
  {
    id: "SJ-2146",
    summary: "Walk-in freezer overshooting setpoint",
    status: "overdue",
    technician: "Marcus Osei",
    visits: 3,
  },
  {
    id: "SJ-2145",
    summary: "Thermostat replacement, suite 400",
    status: "scheduled",
    technician: "Dana Whitfield",
    visits: 1,
  },
  {
    id: "SJ-2144",
    summary: "Boiler pilot fails to stay lit",
    status: "completed",
    technician: "Luis Camarena",
    visits: 2,
  },
];

const STATUSES = [
  { value: "scheduled", label: "Scheduled" },
  { value: "in_progress", label: "In progress" },
  { value: "overdue", label: "Overdue" },
  { value: "completed", label: "Completed" },
];

const TableColumnFiltersMessage = UiSchema.TaggedEnum({
  ChangedFilter: {
    columnKey: Schema.String,
    value: Schema.NullOr(TableFilterValue),
  },
  ClearedFilters: {},
});
type TableColumnFiltersMessage = typeof TableColumnFiltersMessage.Type;

const COLUMNS: readonly TableColumn<Job, TableColumnFiltersMessage>[] = [
  {
    key: "summary",
    header: "Summary",
    width: proportional(2),
    filter: { type: "string" },
  },
  {
    key: "status",
    header: "Status",
    width: pixel(140),
    filter: { type: "enum", values: STATUSES },
    renderCell: (job) =>
      STATUSES.find(({ value }) => value === job.status)?.label ?? "",
  },
  {
    key: "technician",
    header: "Technician",
    width: proportional(1),
    filter: { type: "string" },
  },
  {
    key: "visits",
    header: "Visits",
    width: pixel(96),
    align: "end",
    filter: { type: "integer", minValue: 0 },
  },
];

const JobsTable = Html.ref("JobsTable", "div");

export const TableColumnFilters = Html.component({
  name: "TableColumnFilters",
  model: Schema.Struct({
    filters: Schema.Record(Schema.String, TableFilterValue),
  }),
  message: TableColumnFiltersMessage,
}).make({
  init: () => ({ filters: { status: "scheduled" } }),
  update: ($, message) =>
    TableColumnFiltersMessage.match(message, {
      ChangedFilter: ({ columnKey, value }) =>
        $.evolve({
          filters: (filters) => setTableFilter(filters, columnKey, value),
        }),
      ClearedFilters: () =>
        $.evolve({ filters: () => ({}) }).run(
          HtmlCommand.Focus.make({ ref: JobsTable }).pipe(Command.asNoop),
        ),
    }),
  view: (h, model) =>
    Table(h, {
      data: filterTableData(JOBS, model.filters, COLUMNS),
      columns: COLUMNS,
      idKey: "id",
      hasHover: true,
      "aria-label": "Service jobs",
      filters: model.filters,
      onFilterChange: (columnKey, value) =>
        TableColumnFiltersMessage.ChangedFilter({ columnKey, value }),
      emptyState: EmptyState(h, {
        title: "No matching jobs",
        description: "Change or clear the filters.",
        isCompact: true,
        actions: Button(h, {
          label: "Clear filters",
          onPress: TableColumnFiltersMessage.ClearedFilters(),
        }),
      }),
    })
      .ref(JobsTable)
      .attr("tabindex", "-1"),
});
