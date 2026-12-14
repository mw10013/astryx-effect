import { Tokenizer, TokenizerItem } from "astryx-effect/Tokenizer.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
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

const Tags = Schema.Array(TokenizerItem);

const TokenizerTagsMessage = UiSchema.TaggedEnum({
  PickedTags: { value: Tags },
  CreatedTag: { value: Tags },
});

export const TokenizerTags = Html.component({
  name: "TokenizerTags",
  model: Schema.Struct({ tags: Tags, created: Tags }),
  message: TokenizerTagsMessage,
}).make({
  init: () => ({ tags: TAGS.slice(0, 2), created: [] }),
  update: {
    PickedTags: ($, { value }) => $.evolve({ tags: () => value }),
    // The new tag is the last one picked; the app adds it to what it offers.
    CreatedTag: ($, { value }) =>
      $.evolve({
        tags: () => value,
        created: (created) => [...created, ...value.slice(-1)],
      }),
  },
  view: (h, model) =>
    Tokenizer(h, {
      label: "Tags",
      description:
        "Up to five tags that help buyers find the item. Type a new one to create it.",
      placeholder: "Add tags...",
      hasCreate: true,
      hasClear: true,
      hasEntriesOnFocus: true,
      maxEntries: 5,
      width: 360,
      props: { items: [...TAGS, ...model.created], value: model.tags },
      onEmit: {
        Picked: ({ value }) => TokenizerTagsMessage.PickedTags({ value }),
        Created: ({ value }) => TokenizerTagsMessage.CreatedTag({ value }),
        Queried: () => undefined,
      },
    }),
});
