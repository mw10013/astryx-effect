import { Button } from "astryx-effect/Button.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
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
    checked: ["1"],
  }),
  update: {
    RequestedMenu: ($, { open }) => $.evolve({ open }),
    ChangedQuery: ($, { query }) => $.evolve({ query }),
    Toggled: ($, { value, checked }) =>
      $.evolve({
        checked: (all) =>
          checked ? [...all, value] : all.filter((name) => name !== value),
      }),
    Created: ($) =>
      $.evolve({
        query: "",
        labels: (all) => [...all, $.model.query.trim()],
        checked: (all) => [...all, String($.model.labels.length)],
      }),
  },
  view: (h, model) => {
    const query = model.query.trim();
    const isNew = query !== "" && !model.labels.includes(query);
    return DropdownMenu(h, {
      menuWidth: 240,
      props: {
        open: model.open,
        autoHighlight: true,
        items: [
          ...model.labels.map((label, index) => ({
            value: String(index),
            label,
            checked: model.checked.includes(String(index)),
          })),
          // Its label holds the query, so the kit's filter keeps it.
          ...(isNew ? [{ value: "create", label: `Create “${query}”` }] : []),
        ],
      },
      onEmit: {
        RequestedOpen: () =>
          DropdownMenuFilterMessage.RequestedMenu({ open: true }),
        RequestedClose: () =>
          DropdownMenuFilterMessage.RequestedMenu({ open: false }),
        Picked: ({ value, checked }) =>
          checked === undefined
            ? DropdownMenuFilterMessage.Created()
            : DropdownMenuFilterMessage.Toggled({ value, checked }),
        Highlighted: () => undefined,
        RequestedQuery: ({ query }) =>
          DropdownMenuFilterMessage.ChangedQuery({ query }),
        Settled: () => undefined,
      },
      filterField: {
        label: "Filter labels",
        query: model.query,
        placeholder: "Filter labels",
      },
      items: model.labels.map((_, index) => ({
        type: "checkbox",
        value: String(index),
      })),
      footerItems: isNew ? [{ value: "create", hasCloseOnSelect: false }] : [],
      renderTrigger: ({ trigger }) =>
        Button(h, {
          label: `Labels (${String(model.checked.length)})`,
          element: trigger({ element: h.button }),
        }),
    });
  },
});
