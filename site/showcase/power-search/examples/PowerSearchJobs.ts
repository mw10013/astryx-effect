import {
  createPowerSearchConfig,
  PowerSearch,
  PowerSearchFilter,
} from "astryx-effect/PowerSearch.ts";
import { proportional, Table, type TableColumn } from "astryx-effect/Table.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const STATUSES = [
  { value: "scheduled", label: "Scheduled" },
  { value: "overdue", label: "Overdue" },
  { value: "completed", label: "Completed" },
];

const { config, applyFilters } = createPowerSearchConfig(
  [
    { key: "summary", type: "string", label: "Summary" },
    { key: "status", type: "enum", label: "Status", enumValues: STATUSES },
    { key: "quote", type: "number", label: "Quote" },
    { key: "due", type: "date", label: "Due" },
    { key: "isUrgent", type: "boolean", label: "Urgent" },
  ],
  "Jobs",
);

const day = (date: string) => DateTime.makeUnsafe(`${date}T00:00:00Z`);

const JOBS = [
  {
    id: "SJ-2148",
    summary: "No cooling, rooftop unit 3",
    status: "overdue",
    quote: 1850,
    due: day("2026-03-04"),
    isUrgent: true,
  },
  {
    id: "SJ-2147",
    summary: "Quarterly preventive maintenance",
    status: "scheduled",
    quote: 420,
    due: day("2026-03-12"),
    isUrgent: false,
  },
  {
    id: "SJ-2146",
    summary: "Walk-in freezer overshooting setpoint",
    status: "overdue",
    quote: 960,
    due: day("2026-03-06"),
    isUrgent: true,
  },
  {
    id: "SJ-2145",
    summary: "Boiler pilot fails to stay lit",
    status: "completed",
    quote: 310,
    due: day("2026-02-27"),
    isUrgent: false,
  },
];
type Job = (typeof JOBS)[number];

const PowerSearchJobsMessage = UiSchema.TaggedEnum({
  ChangedFilters: { filters: Schema.Array(PowerSearchFilter) },
});
type PowerSearchJobsMessage = typeof PowerSearchJobsMessage.Type;

const COLUMNS: readonly TableColumn<Job, PowerSearchJobsMessage>[] = [
  { key: "summary", header: "Summary", width: proportional(2) },
  {
    key: "status",
    header: "Status",
    renderCell: (job) =>
      STATUSES.find(({ value }) => value === job.status)?.label ?? "",
  },
  { key: "quote", header: "Quote", align: "end" },
  {
    key: "due",
    header: "Due",
    renderCell: ({ due }) =>
      DateTime.formatUtc(due, { locale: "en-US", dateStyle: "medium" }),
  },
];

export const PowerSearchJobs = Html.component({
  name: "PowerSearchJobs",
  model: Schema.Struct({ filters: Schema.Array(PowerSearchFilter) }),
  message: PowerSearchJobsMessage,
}).make({
  init: () => ({
    filters: [
      {
        field: "status",
        operator: "is",
        value: { type: "enum" as const, value: "overdue" },
      },
    ],
  }),
  update: {
    ChangedFilters: ($, { filters }) => $.set({ filters }),
  },
  view: (h, { filters }) => {
    const jobs = applyFilters(filters, JOBS);
    return VStack(h, { gap: 4 }).children(
      PowerSearch(h, {
        config,
        label: "Filter jobs",
        placeholder: "Filter jobs…",
        startIcon: "search",
        resultCount: jobs.length,
        props: { filters },
        onEmit: {
          Changed: ({ filters: next }) =>
            PowerSearchJobsMessage.ChangedFilters({ filters: next }),
        },
      }),
      Table(h, {
        "aria-label": "Jobs",
        data: jobs,
        columns: COLUMNS,
        idKey: "id",
      }),
    );
  },
});
