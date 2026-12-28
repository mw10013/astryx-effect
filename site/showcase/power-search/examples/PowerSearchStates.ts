import {
  createPowerSearchConfig,
  PowerSearch,
  PowerSearchFilter,
} from "astryx-effect/PowerSearch.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const { config } = createPowerSearchConfig(
  [
    { key: "region", type: "string", label: "Region" },
    { key: "total", type: "number", label: "Total" },
  ],
  "Orders",
);

const FILTERS: readonly PowerSearchFilter[] = [
  {
    field: "region",
    operator: "is",
    value: { type: "string", value: "West" },
    isReadOnly: true,
  },
  {
    field: "total",
    operator: "greater_than",
    value: { type: "float", value: 100 },
  },
];

const PowerSearchStatesMessage = UiSchema.TaggedEnum({
  ChangedFilters: { filters: Schema.Array(PowerSearchFilter) },
});

export const PowerSearchStates = Html.component({
  name: "PowerSearchStates",
  model: Schema.Struct({ filters: Schema.Array(PowerSearchFilter) }),
  message: PowerSearchStatesMessage,
}).make({
  init: () => ({ filters: FILTERS }),
  update: {
    ChangedFilters: ($, { filters }) => $.set({ filters }),
  },
  view: (h, { filters }) =>
    VStack(h, { gap: 4 }).children(
      PowerSearch(h, {
        key: "locked-filter",
        config,
        label: "Orders in your region",
        isLabelHidden: false,
        props: { filters },
        onEmit: {
          Changed: ({ filters: next }) =>
            PowerSearchStatesMessage.ChangedFilters({ filters: next }),
        },
      }),
      PowerSearch(h, {
        key: "read-only",
        config,
        label: "Read-only",
        isLabelHidden: false,
        props: { filters: FILTERS, readOnly: true },
      }),
      PowerSearch(h, {
        key: "disabled",
        config,
        label: "Disabled",
        isLabelHidden: false,
        props: { filters: FILTERS, disabled: true },
      }),
      PowerSearch(h, {
        key: "invalid",
        config,
        label: "Invalid",
        isLabelHidden: false,
        error: "Add a filter to run the report",
        props: { filters: [], invalid: true },
      }),
    ),
});
