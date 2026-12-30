import { Tokenizer } from "astryx-effect/Tokenizer.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Combobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";

const TAGS = [
  { value: "vintage", label: "Vintage" },
  { value: "handmade", label: "Handmade" },
  { value: "linen", label: "Linen" },
  { value: "wool", label: "Wool" },
  { value: "gift", label: "Gift idea" },
  { value: "sale", label: "On sale" },
  { value: "new", label: "New arrival" },
];
const MAX_TAGS = 5;

const { contains } = Combobox.makeComboboxFilter("en");

const TokenizerTagsMessage = UiSchema.TaggedEnum({
  PickedTags: { value: Combobox.ComboboxValue },
  ChangedText: { text: Schema.String },
});

export const TokenizerTags = Html.component({
  name: "TokenizerTags",
  model: Schema.Struct({
    tags: Schema.Array(Combobox.ComboboxItem),
    picked: Schema.Array(Schema.String),
    isOverLimit: Schema.Boolean,
    text: Schema.String,
  }),
  message: TokenizerTagsMessage,
}).make({
  init: () => ({
    tags: TAGS,
    picked: ["vintage", "handmade"],
    isOverLimit: false,
    text: "",
  }),
  update: {
    PickedTags: ($, { value }) => {
      const picked = [value ?? []].flat();
      if (picked.length > MAX_TAGS) return $.evolve({ isOverLimit: true });
      const created = picked.filter(
        (tag) => !$.model.tags.some((known) => known.value === tag),
      );
      return $.evolve({
        picked: () => picked,
        isOverLimit: false,
        tags: (tags) => [
          ...tags,
          ...created.map((tag) => ({ value: tag, label: tag })),
        ],
      });
    },
    ChangedText: ($, { text }) => $.evolve({ text: text.trim() }),
  },
  view: (h, { tags, picked, isOverLimit, text }) =>
    Tokenizer(h, {
      presentation: "auto",
      label: "Tags",
      description:
        "Up to five tags that help buyers find the item. Type a new one to create it.",
      hasClear: true,
      width: 360,
      props: {
        items: tags.some(({ label }) => contains(label, text))
          ? tags
          : [...tags, { value: text, label: `Create "${text}"` }],
        value: picked,
        placeholder: "Add tags...",
        invalid: isOverLimit,
      },
      error: "Five tags at most. Remove one to add another.",
      onEmit: {
        Picked: ({ value }) => TokenizerTagsMessage.PickedTags({ value }),
        RequestedInputValue: ({ inputValue }) =>
          TokenizerTagsMessage.ChangedText({ text: inputValue }),
      },
    }),
});
