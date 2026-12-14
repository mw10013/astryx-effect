import { Button } from "astryx-effect/Button.ts";
import { InputGroup } from "astryx-effect/InputGroup.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";

const STATUSES = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
];

const InputGroupFilterBarMessage = UiSchema.TaggedEnum({
  PickedStatus: { value: Select.SelectValue },
  ChangedQuery: { value: Schema.String },
  PressedSearch: {},
});

export const InputGroupFilterBar = Html.component({
  name: "InputGroupFilterBar",
  model: Schema.Struct({
    status: Select.SelectValue,
    query: Schema.String,
    searched: Schema.String,
  }),
  message: InputGroupFilterBarMessage,
}).make({
  init: () => ({ status: "all", query: "", searched: "" }),
  update: {
    PickedStatus: ($, { value }) => $.evolve({ status: () => value }),
    ChangedQuery: ($, { value }) => $.evolve({ query: () => value }),
    PressedSearch: ($) => {
      const status =
        STATUSES.find(({ value }) => value === $.model.status)?.label ?? "All";
      return $.evolve({
        searched: () => `${status} issues matching "${$.model.query}"`,
      });
    },
  },
  view: (h, model) =>
    VStack(h, { gap: 2, width: 400 }).children(
      InputGroup(
        h,
        { label: "Search issues", isLabelHidden: true, props: {} },
        (group) => [
          Selector(h, {
            label: "Status",
            props: { items: STATUSES, value: model.status },
            onEmit: {
              Picked: ({ value }) =>
                InputGroupFilterBarMessage.PickedStatus({ value }),
            },
            inputGroup: group,
          }),
          TextInput(h, {
            label: "Query",
            type: "search",
            placeholder: "Search issues",
            props: { value: model.query },
            onUpdate: ({ value }) =>
              InputGroupFilterBarMessage.ChangedQuery({ value }),
            inputGroup: group,
          }),
          Button(h, {
            label: "Search",
            variant: "primary",
            onPress: InputGroupFilterBarMessage.PressedSearch(),
            inputGroup: group,
          }),
        ],
      ),
      Text(h, { type: "supporting" }).children(
        model.searched === "" ? "No search yet" : `Searched ${model.searched}`,
      ),
    ),
});
