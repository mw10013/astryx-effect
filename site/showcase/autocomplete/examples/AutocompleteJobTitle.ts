import { Autocomplete } from "astryx-effect/Autocomplete.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const TITLES = [
  "Account manager",
  "Data analyst",
  "Product designer",
  "Product manager",
  "Software engineer",
].map((title) => ({ value: title, label: title }));

const AutocompleteJobTitleMessage = UiSchema.TaggedEnum({
  UpdatedTitle: { title: Schema.String },
});

export const AutocompleteJobTitle = Html.component({
  name: "AutocompleteJobTitle",
  model: Schema.Struct({ title: Schema.String }),
  message: AutocompleteJobTitleMessage,
}).make({
  init: () => ({ title: "" }),
  update: ($, { title }) => $.evolve({ title: () => title }),
  view: (h, model) =>
    VStack(h, { gap: 2, width: 280 }).children(
      Autocomplete(h, {
        label: "Job title",
        placeholder: "Such as Product manager",
        emptySearchText: "No suggestions. Your own title is fine.",
        props: { items: TITLES, value: model.title },
        onEmit: {
          Updated: ({ value }) =>
            AutocompleteJobTitleMessage.UpdatedTitle({ title: value }),
        },
      }),
      Text(h, { type: "supporting" }).children(
        `Value: ${model.title === "" ? "none" : model.title}`,
      ),
    ),
});
