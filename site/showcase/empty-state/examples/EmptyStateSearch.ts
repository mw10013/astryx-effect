import { Button } from "astryx-effect/Button.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as UiSchema from "effect/ui/UiSchema";

const FRUITS = ["Apple", "Banana", "Cherry", "Grape", "Mango", "Pear"];

const EmptyStateSearchMessage = UiSchema.TaggedEnum({
  ChangedQuery: { value: Schema.String },
  ClearedQuery: {},
});

const SearchBox = Html.ref("EmptyStateSearchBox", "input");

export const EmptyStateSearch = Html.component({
  name: "EmptyStateSearch",
  model: Schema.Struct({ query: Schema.String }),
  message: EmptyStateSearchMessage,
}).make({
  init: () => ({ query: "kiwi" }),
  update: {
    ChangedQuery: ($, { value }) => $.evolve({ query: () => value }),
    ClearedQuery: ($) =>
      $.evolve({ query: () => "" }).run(
        HtmlCommand.Focus.make({ ref: SearchBox }).pipe(Command.asNoop),
      ),
  },
  view: (h, model) => {
    const matches = FRUITS.filter((fruit) =>
      fruit.toLowerCase().includes(model.query.trim().toLowerCase()),
    );
    return VStack(h, { gap: 3, width: 360 }).children(
      TextInput(h, {
        label: "Search fruit",
        element: h.input.ref(SearchBox),
        props: { value: model.query },
        onUpdate: ({ value }) =>
          EmptyStateSearchMessage.ChangedQuery({ value }),
      }),
      matches.length === 0
        ? EmptyState(h, {
            headingLevel: 2,
            title: "No results found",
            description: `Nothing matches "${model.query}". Try another search.`,
            actions: Button(h, {
              label: "Clear search",
              onPress: EmptyStateSearchMessage.ClearedQuery(),
            }),
          })
        : VStack(h, { gap: 1 }).children(
            ...matches.map((fruit) => Text(h).children(fruit)),
          ),
    );
  },
});
