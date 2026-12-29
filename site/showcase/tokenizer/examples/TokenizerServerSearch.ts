import { SearchAnswer, Tokenizer } from "astryx-effect/Tokenizer.ts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as Combobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";

const PEOPLE = [
  { value: "ines", label: "Ines Duarte", description: "ines@harbor.example" },
  {
    value: "ingrid",
    label: "Ingrid Solberg",
    description: "ingrid@harbor.example",
  },
  { value: "omar", label: "Omar Haddad", description: "omar@harbor.example" },
  { value: "priya", label: "Priya Raman", description: "priya@harbor.example" },
  { value: "yuki", label: "Yuki Tanaka", description: "yuki@harbor.example" },
];

const TokenizerServerSearchMessage = UiSchema.TaggedEnum({
  AskedForPeople: { id: Schema.Number, query: Schema.String },
  FoundPeople: { answer: SearchAnswer },
  PickedPeople: { value: Combobox.ComboboxValue },
});

/** Stands in for a server; an empty query finds nothing. */
const FindPeople = Command.make(
  "TokenizerServerSearch.FindPeople",
  { args: { id: Schema.Number, query: Schema.String } },
  ({ id, query }) => {
    const text = query.trim().toLowerCase();
    return Effect.as(
      Effect.sleep("500 millis"),
      TokenizerServerSearchMessage.FoundPeople({
        answer: {
          id,
          items:
            text === ""
              ? []
              : PEOPLE.filter(({ label }) =>
                  label.toLowerCase().includes(text),
                ),
        },
      }),
    );
  },
);

export const TokenizerServerSearch = Html.component({
  name: "TokenizerServerSearch",
  model: Schema.Struct({
    answer: Schema.optional(SearchAnswer),
    invited: Schema.Array(Schema.String),
  }),
  message: TokenizerServerSearchMessage,
}).make({
  init: () => ({ invited: ["omar"] }),
  update: {
    AskedForPeople: ($, { id, query }) => $.run(FindPeople.make({ id, query })),
    FoundPeople: ($, { answer }) => $.evolve({ answer: () => answer }),
    PickedPeople: ($, { value }) =>
      $.evolve({ invited: () => [value ?? []].flat() }),
  },
  view: (h, { answer, invited }) =>
    Tokenizer(h, {
      label: "Invite to the review",
      emptySearchText: "Nobody by that name",
      width: 360,
      props: {
        items: PEOPLE.filter(({ value }) => invited.includes(value)),
        value: invited,
        placeholder: "Type a name",
        search: { answer },
      },
      onEmit: {
        Picked: ({ value }) =>
          TokenizerServerSearchMessage.PickedPeople({ value }),
        Queried: ({ id, query }) =>
          TokenizerServerSearchMessage.AskedForPeople({ id, query }),
      },
    }),
});
