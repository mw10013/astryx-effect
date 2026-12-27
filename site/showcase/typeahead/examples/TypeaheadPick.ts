import { svg } from "astryx-effect/glyph.ts";
import { Text } from "astryx-effect/Text.ts";
import { Typeahead } from "astryx-effect/Typeahead.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Combobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";
import { Search as SearchSvg } from "lucide-static";

const Search = svg(SearchSvg);

const CITIES = [
  { value: "nyc", label: "New York" },
  { value: "lon", label: "London" },
  { value: "par", label: "Paris" },
  { value: "tok", label: "Tokyo" },
  { value: "syd", label: "Sydney" },
  { value: "sfo", label: "San Francisco" },
];

const TypeaheadPickMessage = UiSchema.TaggedEnum({
  PickedCity: { value: Combobox.ComboboxValue },
});

export const TypeaheadPick = Html.component({
  name: "TypeaheadPick",
  model: Schema.Struct({ city: Combobox.ComboboxValue }),
  message: TypeaheadPickMessage,
}).make({
  init: () => ({ city: null }),
  update: ($, { value }) => $.evolve({ city: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 2, width: 280 }).children(
      Typeahead(h, {
        label: "City",
        startIcon: Search,
        props: {
          items: CITIES,
          value: model.city,
          placeholder: "Search cities...",
        },
        onEmit: {
          Picked: ({ value }) => TypeaheadPickMessage.PickedCity({ value }),
        },
      }),
      Text(h, { type: "supporting", color: "secondary" }).children(
        `Picked: ${CITIES.find((city) => city.value === model.city)?.label ?? "nothing"}`,
      ),
    ),
});
