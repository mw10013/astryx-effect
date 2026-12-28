import { Avatar } from "astryx-effect/Avatar.ts";
import {
  ChatComposer,
  ChatDraft,
  ChatSuggestions,
  type ChatTrigger,
  emptyDraft,
} from "astryx-effect/ChatComposer.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PEOPLE = [
  { name: "Amara Osei", role: "Store lead, Alameda" },
  { name: "Bruno Keller", role: "Buyer, bikes" },
  { name: "Chloe Tran", role: "Mechanic, Fruitvale" },
  { name: "Diego Marsh", role: "Store lead, Fruitvale" },
  { name: "Elif Aydin", role: "Delivery" },
] as const;

const TRIGGERS: readonly ChatTrigger[] = [
  {
    character: "@",
    hasMultiWordQuery: true,
    label: "People",
    loadingText: "Looking for people…",
    emptyText: "No one by that name",
  },
];

const Message = UiSchema.TaggedEnum({
  Edited: { draft: ChatDraft, revision: Schema.Number },
  Submitted: {},
  Queried: { query: Schema.String, id: Schema.Number },
  Found: { suggestions: ChatSuggestions },
});

const FindPeople = Command.make(
  "ChatComposerSearch.FindPeople",
  { args: { query: Schema.String, id: Schema.Number }, mode: "switch" },
  ({ query, id }) =>
    Effect.sleep("600 millis").pipe(
      Effect.as(
        Message.Found({
          suggestions: {
            id,
            items: PEOPLE.filter(({ name }) =>
              name.toLowerCase().includes(query.toLowerCase()),
            ).map(({ name }) => ({
              id: name,
              label: name,
              insertion: { value: `@${name}`, label: name, variant: "teal" },
            })),
          },
        }),
      ),
    ),
);

export const ChatComposerSearch = Html.component({
  name: "ChatComposerSearch",
  model: Schema.Struct({
    draft: ChatDraft,
    revision: Schema.Number,
    suggestions: Schema.UndefinedOr(ChatSuggestions),
  }),
  message: Message,
  restore: false,
}).make({
  init: () => ({ draft: emptyDraft, revision: 0, suggestions: undefined }),
  update: {
    Edited: ($, { draft, revision }) => $.evolve({ draft, revision }),
    Submitted: ($) => $.evolve({ draft: emptyDraft }),
    Queried: ($, { query, id }) => $.run(FindPeople.make({ query, id })),
    Found: ($, { suggestions }) => $.evolve({ suggestions }),
  },
  view: (h, { draft, revision, suggestions }) =>
    VStack(h, { width: "100%", maxWidth: 480 }).children(
      ChatComposer(h, {
        key: "composer",
        label: "Message to Bike Hub",
        placeholder: "Write to Bike Hub, @ to mention someone",
        props: { draft, revision, suggestions, triggers: TRIGGERS },
        renderSuggestion: ({ id, label }) =>
          HStack(h, { gap: 2, vAlign: "center" }).children(
            Avatar(h, { key: id, name: label, size: "sm" }),
            VStack(h, {}).children(
              Text(h, { type: "body" }).children(label),
              Text(h, { type: "supporting" }).children(
                PEOPLE.find(({ name }) => name === id)?.role,
              ),
            ),
          ),
        onEmit: {
          Edited: (edited) =>
            Message.Edited({
              draft: edited.draft,
              revision: edited.revision,
            }),
          Submitted: () => Message.Submitted(),
          Stopped: () => undefined,
          AddedFiles: () => undefined,
          RejectedFiles: () => undefined,
          PastedText: () => undefined,
          Queried: ({ query, id }) => Message.Queried({ query, id }),
          AcceptedSuggestion: () => undefined,
        },
      }),
    ),
});
