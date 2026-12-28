import { Button } from "astryx-effect/Button.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const DropdownMenuFilterMessage = UiSchema.TaggedEnum({
  RequestedMenu: { open: Schema.Boolean },
  ChangedQuery: { query: Schema.String },
  Toggled: { value: Schema.String, checked: Schema.Boolean },
  Created: {},
});

export const DropdownMenuFilter = Html.component({
  name: "DropdownMenuFilter",
  model: Schema.Struct({
    open: Schema.Boolean,
    query: Schema.String,
    labels: Schema.Array(Schema.String),
    checked: Schema.Array(Schema.String),
  }),
  message: DropdownMenuFilterMessage,
}).make({
  init: () => ({
    open: false,
    query: "",
    labels: [
      "Accessibility",
      "Bug",
      "Documentation",
      "Performance",
      "Regression",
    ],
    checked: ["Bug"],
  }),
  update: {
    RequestedMenu: ($, { open }) => $.evolve({ open, query: "" }),
    ChangedQuery: ($, { query }) => $.evolve({ query }),
    Toggled: ($, { value, checked }) =>
      $.evolve({
        checked: (all) =>
          checked ? [...all, value] : all.filter((name) => name !== value),
      }),
    Created: ($) => {
      const name = $.model.query.trim();
      return name === "" || $.model.labels.includes(name)
        ? $.model
        : $.evolve({
            query: "",
            labels: (all) => [...all, name],
            checked: (all) => [...all, name],
          });
    },
  },
  view: (h, model) => {
    const query = model.query.trim();
    const shown = model.labels.filter((label) =>
      label.toLowerCase().includes(query.toLowerCase()),
    );
    return DropdownMenu(h, {
      menuWidth: 240,
      props: {
        open: model.open,
        items: shown.map((label) => ({
          value: label,
          label,
          checked: model.checked.includes(label),
        })),
      },
      onEmit: {
        RequestedOpen: () =>
          DropdownMenuFilterMessage.RequestedMenu({ open: true }),
        RequestedClose: () =>
          DropdownMenuFilterMessage.RequestedMenu({ open: false }),
        Picked: ({ value, checked }) =>
          DropdownMenuFilterMessage.Toggled({
            value,
            checked: checked === true,
          }),
        Highlighted: () => undefined,
        RequestedQuery: () => undefined,
        Settled: () => undefined,
      },
      header: TextInput(h, {
        label: "Filter labels",
        isLabelHidden: true,
        placeholder: "Filter labels",
        size: "sm",
        props: { value: model.query },
        onUpdate: ({ value }) =>
          DropdownMenuFilterMessage.ChangedQuery({ query: value }),
      }),
      items:
        shown.length === 0
          ? [
              {
                type: "content",
                content: VStack(h, {
                  paddingInline: 2,
                  paddingBlock: 1,
                }).children(
                  Text(h, { type: "supporting" }).children("No label matches"),
                ),
              },
            ]
          : shown.map((value) => ({ type: "checkbox", value })),
      footer: Button(h, {
        label: query === "" ? "Create label" : `Create “${query}”`,
        variant: "ghost",
        size: "sm",
        props: { disabled: query === "" || model.labels.includes(query) },
        onPress: DropdownMenuFilterMessage.Created(),
      }),
      renderTrigger: ({ trigger }) =>
        Button(h, {
          label: `Labels (${String(model.checked.length)})`,
          element: trigger({ element: h.button }),
        }),
    });
  },
});
