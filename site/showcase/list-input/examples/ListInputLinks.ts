import { ListInput } from "astryx-effect/ListInput.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const ListInputLinksMessage = UiSchema.TaggedEnum({
  AddedLink: {},
  RemovedLink: { index: Schema.Number },
  ReorderedLinks: { from: Schema.Number, to: Schema.Number },
  EditedLink: { index: Schema.Number, url: Schema.String },
});

export const ListInputLinks = Html.component({
  name: "ListInputLinks",
  model: Schema.Struct({
    links: Schema.Array(
      Schema.Struct({ id: Schema.String, url: Schema.String }),
    ),
    nextId: Schema.Number,
  }),
  message: ListInputLinksMessage,
}).make({
  init: () => ({
    links: [
      { id: "1", url: "https://ada.example.com" },
      { id: "2", url: "https://photos.example.com/ada" },
    ],
    nextId: 3,
  }),
  update: ($, message) => {
    const links = [...$.model.links];
    return ListInputLinksMessage.match(message, {
      AddedLink: () => ({
        links: [...links, { id: String($.model.nextId), url: "" }],
        nextId: $.model.nextId + 1,
      }),
      RemovedLink: ({ index }) =>
        $.evolve({ links: () => links.filter((_link, at) => at !== index) }),
      ReorderedLinks: ({ from, to }) => {
        links.splice(to, 0, ...links.splice(from, 1));
        return $.evolve({ links: () => links });
      },
      EditedLink: ({ index, url }) =>
        $.evolve({
          links: () =>
            links.map((link, at) => (at === index ? { ...link, url } : link)),
        }),
    });
  },
  view: (h, model) =>
    VStack(h, { width: "100%", maxWidth: 420 }).children(
      ListInput(h, {
        label: "Profile links",
        description: "Shown on your profile in this order, four at most.",
        isOptional: true,
        itemName: "link",
        value: model.links,
        getItemKey: ({ id }) => id,
        maxItems: 4,
        handlePlacement: "start",
        handleRevealBehavior: "always",
        columns: [
          {
            key: "url",
            header: "Address",
            renderInput: ({ item, index, key, label, isLabelHidden }) =>
              TextInput(h, {
                key,
                label,
                isLabelHidden,
                type: "url",
                placeholder: "https://",
                props: { value: item.url },
                onUpdate: ({ value }) =>
                  ListInputLinksMessage.EditedLink({ index, url: value }),
              }),
          },
        ],
        props: { reorderable: true },
        onEmit: {
          Added: () => ListInputLinksMessage.AddedLink(),
          Removed: ({ index }) => ListInputLinksMessage.RemovedLink({ index }),
          Reordered: ({ from, to }) =>
            ListInputLinksMessage.ReorderedLinks({ from, to }),
        },
      }),
    ),
});
