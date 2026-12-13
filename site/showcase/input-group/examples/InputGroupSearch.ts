import { Button } from "astryx-effect/Button.ts";
import { InputGroup } from "astryx-effect/InputGroup.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const InputGroupSearchMessage = UiSchema.TaggedEnum({
  ChangedQuery: { value: Schema.String },
  PressedSearch: {},
});

export const InputGroupSearch = Html.component({
  name: "InputGroupSearch",
  model: Schema.Struct({ query: Schema.String, searched: Schema.String }),
  message: InputGroupSearchMessage,
}).make({
  init: () => ({ query: "", searched: "" }),
  update: {
    ChangedQuery: ($, { value }) => $.evolve({ query: () => value }),
    PressedSearch: ($) => $.evolve({ searched: () => $.model.query }),
  },
  view: (h, model) =>
    VStack(h, { gap: 2, width: 320 }).children(
      InputGroup(
        h,
        { label: "Search", isLabelHidden: true, props: {} },
        (group) => [
          TextInput(h, {
            label: "Query",
            type: "search",
            placeholder: "Search products",
            props: { value: model.query },
            onUpdate: ({ value }) =>
              InputGroupSearchMessage.ChangedQuery({ value }),
            inputGroup: group,
          }),
          Button(h, {
            label: "Search",
            variant: "primary",
            onPress: InputGroupSearchMessage.PressedSearch(),
            inputGroup: group,
          }),
        ],
      ),
      Text(h, { type: "supporting" }).children(
        model.searched === ""
          ? "No search yet"
          : `Searched for ${model.searched}`,
      ),
    ),
});
