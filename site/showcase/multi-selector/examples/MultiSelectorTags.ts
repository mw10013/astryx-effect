import { MultiSelector } from "astryx-effect/MultiSelector.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Combobox from "effect/ui/kit/Combobox";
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

const { contains } = Combobox.makeComboboxFilter("en");

const MultiSelectorTagsMessage = UiSchema.TaggedEnum({
  PickedCategories: { value: Combobox.ComboboxValue },
  ChangedText: { text: Schema.String },
});

export const MultiSelectorTags = Html.component({
  name: "MultiSelectorTags",
  model: Schema.Struct({
    categories: Schema.Array(Combobox.ComboboxItem),
    picked: Schema.Array(Schema.String),
    text: Schema.String,
  }),
  message: MultiSelectorTagsMessage,
}).make({
  init: () => ({
    categories: CATEGORIES,
    picked: ["knitwear", "denim"],
    text: "",
  }),
  update: {
    PickedCategories: ($, { value }) => {
      const picked = [value ?? []].flat();
      const created = picked.filter(
        (category) =>
          !$.model.categories.some((known) => known.value === category),
      );
      return $.evolve({
        picked: () => picked,
        categories: (categories) => [
          ...categories,
          ...created.map((category) => ({ value: category, label: category })),
        ],
      });
    },
    ChangedText: ($, { text }) => $.evolve({ text: text.trim() }),
  },
  view: (h, { categories, picked, text }) =>
    MultiSelector(h, {
      presentation: "auto",
      label: "Categories",
      description:
        "Where the item is listed in the shop. Search for a new one to create it.",
      options: categories.some(({ label }) => contains(label, text))
        ? categories
        : [...categories, { value: text, label: `Create "${text}"` }],
      triggerDisplay: "badges",
      hasSearch: true,
      hasClear: true,
      width: 360,
      props: { value: picked, autoHighlight: true },
      onEmit: {
        Picked: ({ value }) =>
          MultiSelectorTagsMessage.PickedCategories({ value }),
        RequestedInputValue: ({ inputValue }) =>
          MultiSelectorTagsMessage.ChangedText({ text: inputValue }),
      },
    }),
});
