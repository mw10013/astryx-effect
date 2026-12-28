import {
  createPowerSearchConfig,
  PowerSearch,
  PowerSearchFilter,
} from "astryx-effect/PowerSearch.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const { config } = createPowerSearchConfig(
  [
    { key: "customer", type: "string", label: "Customer" },
    {
      key: "status",
      type: "enum",
      label: "Status",
      enumValues: [
        { value: "scheduled", label: "Scheduled" },
        { value: "overdue", label: "Overdue" },
        { value: "done", label: "Done" },
      ],
    },
    { key: "quote", type: "number", label: "Quote" },
    { key: "due", type: "date", label: "Due" },
    { key: "urgent", type: "boolean", label: "Urgent" },
  ],
  "Jobs",
);

const PowerSearchSheetsMessage = UiSchema.TaggedEnum({
  ChangedFilters: { filters: Schema.Array(PowerSearchFilter) },
});

export const PowerSearchSheets = Html.component({
  name: "PowerSearchSheets",
  model: Schema.Struct({ filters: Schema.Array(PowerSearchFilter) }),
  message: PowerSearchSheetsMessage,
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
  view: (h, { filters }) =>
    PowerSearch(h, {
      config,
      label: "Filter jobs",
      placeholder: "Filter jobs",
      presentation: "bottom-sheet",
      props: { filters },
      onEmit: {
        Changed: ({ filters: next }) =>
          PowerSearchSheetsMessage.ChangedFilters({ filters: next }),
      },
    }),
});
