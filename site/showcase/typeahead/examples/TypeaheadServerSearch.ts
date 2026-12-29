import { Text } from "astryx-effect/Text.ts";
import { SearchAnswer, Typeahead } from "astryx-effect/Typeahead.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as Combobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";

const AIRPORTS = [
  {
    value: "AMS",
    label: "Amsterdam Schiphol",
    description: "AMS, Netherlands",
  },
  { value: "BCN", label: "Barcelona El Prat", description: "BCN, Spain" },
  { value: "BER", label: "Berlin Brandenburg", description: "BER, Germany" },
  { value: "HND", label: "Tokyo Haneda", description: "HND, Japan" },
  { value: "LGW", label: "London Gatwick", description: "LGW, United Kingdom" },
  {
    value: "LHR",
    label: "London Heathrow",
    description: "LHR, United Kingdom",
  },
  {
    value: "LIS",
    label: "Lisbon Humberto Delgado",
    description: "LIS, Portugal",
  },
  { value: "NRT", label: "Tokyo Narita", description: "NRT, Japan" },
];
const NEARBY = new Set(["BER", "AMS"]);

const TypeaheadServerSearchMessage = UiSchema.TaggedEnum({
  AskedForAirports: { id: Schema.Number, query: Schema.String },
  FoundAirports: { answer: SearchAnswer },
  PickedAirport: { value: Combobox.ComboboxValue },
});

/** Stands in for a server that is slow, and down for "offline". */
const FindAirports = Command.make(
  "TypeaheadServerSearch.FindAirports",
  { args: { id: Schema.Number, query: Schema.String } },
  ({ id, query }) => {
    const text = query.trim().toLowerCase();
    const items = AIRPORTS.filter(({ value, label, description }) =>
      text === ""
        ? NEARBY.has(value)
        : `${label} ${description}`.toLowerCase().includes(text),
    );
    return Effect.as(
      Effect.sleep("700 millis"),
      TypeaheadServerSearchMessage.FoundAirports({
        answer:
          text === "offline"
            ? { id, error: "Airports can't be searched right now" }
            : { id, items },
      }),
    );
  },
);

export const TypeaheadServerSearch = Html.component({
  name: "TypeaheadServerSearch",
  model: Schema.Struct({
    answer: Schema.optional(SearchAnswer),
    airport: Schema.NullOr(Schema.String),
  }),
  message: TypeaheadServerSearchMessage,
}).make({
  init: () => ({ airport: null }),
  update: {
    AskedForAirports: ($, { id, query }) =>
      $.run(FindAirports.make({ id, query })),
    FoundAirports: ($, { answer }) => $.evolve({ answer: () => answer }),
    PickedAirport: ($, { value }) =>
      $.evolve({ airport: () => (typeof value === "string" ? value : null) }),
  },
  view: (h, { answer, airport }) => {
    const picked = AIRPORTS.filter(({ value }) => value === airport);
    return VStack(h, { gap: 2, width: 320 }).children(
      Typeahead(h, {
        label: "Departure airport",
        emptySearchText: "No airport by that name",
        props: {
          items: picked,
          value: airport,
          placeholder: "City or code",
          search: { answer },
        },
        onEmit: {
          Picked: ({ value }) =>
            TypeaheadServerSearchMessage.PickedAirport({ value }),
          Queried: ({ id, query }) =>
            TypeaheadServerSearchMessage.AskedForAirports({ id, query }),
        },
      }),
      Text(h, { type: "supporting", color: "secondary" }).children(
        picked[0]?.description ?? "No airport picked",
      ),
    );
  },
});
