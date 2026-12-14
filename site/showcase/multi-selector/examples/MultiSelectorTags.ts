import { MultiSelector } from "astryx-effect/MultiSelector.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const CATEGORIES = [
  { value: "outerwear", label: "Outerwear" },
  { value: "knitwear", label: "Knitwear" },
  { value: "denim", label: "Denim" },
  { value: "shirts", label: "Shirts" },
  { value: "accessories", label: "Accessories" },
  { value: "footwear", label: "Footwear" },
  { value: "archive", label: "Archive", disabled: true },
];

const MultiSelectorTagsMessage = UiSchema.TaggedEnum({
  PickedCategories: { value: Schema.Array(Schema.String) },
  CreatedCategory: { value: Schema.Array(Schema.String), query: Schema.String },
});

export const MultiSelectorTags = Html.component({
  name: "MultiSelectorTags",
  model: Schema.Struct({
    categories: Schema.Array(Schema.String),
    created: Schema.Array(Schema.String),
  }),
  message: MultiSelectorTagsMessage,
}).make({
  init: () => ({ categories: ["knitwear", "denim"], created: [] }),
  update: {
    PickedCategories: ($, { value }) => $.evolve({ categories: () => value }),
    // The new category's value is its name, as the selection holds it.
    CreatedCategory: ($, { value, query }) =>
      $.evolve({
        categories: () => value,
        created: (created) => [...created, query],
      }),
  },
  view: (h, model) =>
    MultiSelector(h, {
      label: "Categories",
      description:
        "Where the item is listed in the shop. Search for a new one to create it.",
      options: [...CATEGORIES, ...model.created],
      triggerDisplay: "badges",
      hasSearch: true,
      hasCreate: true,
      hasSelectAll: true,
      hasClear: true,
      width: 360,
      props: { value: model.categories },
      onEmit: {
        Picked: ({ value }) =>
          MultiSelectorTagsMessage.PickedCategories({ value }),
        Created: ({ value, query }) =>
          MultiSelectorTagsMessage.CreatedCategory({ value, query }),
      },
    }),
});
