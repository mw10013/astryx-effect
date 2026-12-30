import { Selector, SelectorOption } from "astryx-effect/Selector.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";

const ZONES = [
  { value: "America/Los_Angeles", label: "Los Angeles", offset: "UTC−8" },
  { value: "America/Chicago", label: "Chicago", offset: "UTC−6" },
  { value: "America/New_York", label: "New York", offset: "UTC−5" },
  { value: "America/Sao_Paulo", label: "São Paulo", offset: "UTC−3" },
  { value: "Europe/London", label: "London", offset: "UTC+0" },
  { value: "Europe/Berlin", label: "Berlin", offset: "UTC+1" },
  { value: "Africa/Nairobi", label: "Nairobi", offset: "UTC+3" },
  { value: "Asia/Kolkata", label: "Kolkata", offset: "UTC+5:30" },
  { value: "Asia/Singapore", label: "Singapore", offset: "UTC+8" },
  { value: "Asia/Tokyo", label: "Tokyo", offset: "UTC+9" },
  { value: "Australia/Sydney", label: "Sydney", offset: "UTC+11" },
];
const OFFSETS = new Map(ZONES.map(({ value, offset }) => [value, offset]));

const SelectorSearchMessage = UiSchema.TaggedEnum({
  PickedZone: { value: Select.SelectValue },
});

export const SelectorSearch = Html.component({
  name: "SelectorSearch",
  model: Schema.Struct({ zone: Select.SelectValue }),
  message: SelectorSearchMessage,
}).make({
  init: () => ({ zone: "Europe/Berlin" }),
  update: ($, { value }) => $.evolve({ zone: () => value }),
  view: (h, model) =>
    Selector(h, {
      presentation: "auto",
      label: "Time zone",
      hasSearch: true,
      searchPlaceholder: "Search cities",
      emptySearchText: "No city by that name",
      hasClear: true,
      width: 280,
      props: {
        items: ZONES,
        value: model.zone,
        placeholder: "Pick a city",
        autoHighlight: true,
      },
      onEmit: {
        Picked: ({ value }) => SelectorSearchMessage.PickedZone({ value }),
      },
      renderOption: ({ value, label }) =>
        SelectorOption(h, {
          label,
          endContent: Text(h, { type: "supporting" }).children(
            OFFSETS.get(value),
          ),
        }),
    }),
});
