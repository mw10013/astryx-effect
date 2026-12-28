import {
  PowerSearch,
  type PowerSearchConfig,
  PowerSearchFilter,
} from "astryx-effect/PowerSearch.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PEOPLE = [
  { id: "ada", label: "Ada Lovelace" },
  { id: "grace", label: "Grace Hopper" },
  { id: "katherine", label: "Katherine Johnson" },
];

const CONFIG: PowerSearchConfig = {
  name: "Visits",
  contentSearchFieldKey: "notes",
  fields: [
    {
      key: "notes",
      label: "Notes",
      description: "Any text finds a visit by its notes",
      operators: [
        { key: "contains", label: "contain", value: { type: "string" } },
      ],
    },
    {
      key: "technician",
      label: "Technician",
      operators: [
        {
          key: "is_any_of",
          label: "is any of",
          value: { type: "entity_list", searchSource: { items: PEOPLE } },
          isValueOnlyMatchAllowed: true,
        },
      ],
    },
    {
      key: "arrival",
      label: "Arrival",
      group: "Time",
      icon: "clock",
      operators: [
        {
          key: "after",
          label: "is after",
          value: { type: "time", minValue: "07:00", maxValue: "18:00" },
        },
      ],
    },
    {
      key: "booked",
      label: "Booked",
      group: "Time",
      operators: [
        {
          key: "since",
          label: "since",
          value: { type: "date_relative", isFutureAllowed: false },
        },
      ],
    },
    {
      key: "zip",
      label: "Zip code",
      operators: [
        {
          key: "near",
          label: "is near",
          value: {
            type: "custom",
            getString: (zip) => `${zip} (10 miles)`,
            Editor: (h, { key, value, isDisabled, onChange }) =>
              TextInput(h, {
                key,
                label: "Zip code",
                isLabelHidden: true,
                placeholder: "90210",
                props: { value: value ?? "", disabled: isDisabled },
                onUpdate: ({ value: zip }) => onChange(zip === "" ? null : zip),
              }),
          },
        },
      ],
    },
    {
      key: "any",
      label: "Any of",
      operators: [{ key: "of", label: "of", value: { type: "nested" } }],
    },
  ],
};

const PowerSearchOperatorsMessage = UiSchema.TaggedEnum({
  ChangedFilters: { filters: Schema.Array(PowerSearchFilter) },
});

export const PowerSearchOperators = Html.component({
  name: "PowerSearchOperators",
  model: Schema.Struct({ filters: Schema.Array(PowerSearchFilter) }),
  message: PowerSearchOperatorsMessage,
}).make({
  init: () => ({
    filters: [
      {
        field: "arrival",
        operator: "after",
        value: { type: "time" as const, value: "09:30" },
      },
    ],
  }),
  update: {
    ChangedFilters: ($, { filters }) => $.set({ filters }),
  },
  view: (h, { filters }) =>
    PowerSearch(h, {
      config: CONFIG,
      label: "Filter visits",
      props: { filters },
      onEmit: {
        Changed: ({ filters: next }) =>
          PowerSearchOperatorsMessage.ChangedFilters({ filters: next }),
      },
    }),
});
