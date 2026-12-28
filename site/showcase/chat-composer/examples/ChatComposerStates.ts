import {
  ChatComposer,
  type ChatComposerLookProps,
  ChatDraft,
  fromText,
  serialize,
} from "astryx-effect/ChatComposer.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const LIMIT = 80;

const Message = UiSchema.TaggedEnum({
  Edited: {
    name: Schema.String,
    draft: ChatDraft,
    revision: Schema.Number,
  },
});

const Kept = Schema.Struct({ draft: ChatDraft, revision: Schema.Number });

const DRAFTS = {
  Limited: "Can you hold the blue frame until Saturday?",
  Failed: "Is the Fruitvale store open on Monday?",
  Compact: "",
  Disabled: "",
};

const LOOKS: Readonly<Record<string, ChatComposerLookProps<never>>> = {
  Limited: { elevation: "none", placeholder: "Write to the store" },
  Failed: {
    status: {
      type: "error",
      message: "Your message was not sent. Check your connection.",
    },
  },
  Compact: { density: "compact", placeholder: "Reply" },
  Disabled: { placeholder: "This conversation is closed" },
};

export const ChatComposerStates = Html.component({
  name: "ChatComposerStates",
  model: Schema.Struct({ kept: Schema.Record(Schema.String, Kept) }),
  message: Message,
  restore: false,
}).make({
  init: () => ({
    kept: Object.fromEntries(
      Object.entries(DRAFTS).map(([name, text]) => [
        name,
        { draft: fromText(text), revision: 0 },
      ]),
    ),
  }),
  update: {
    Edited: ($, { name, draft, revision }) => {
      const before = $.model.kept[name]?.draft ?? draft;
      const isTooLong = name === "Limited" && serialize(draft).length > LIMIT;
      return $.evolve({
        kept: {
          ...$.model.kept,
          [name]: { draft: isTooLong ? before : draft, revision },
        },
      });
    },
  },
  view: (h, { kept }) =>
    VStack(h, { gap: 4, width: "100%", maxWidth: 480 }).children(
      Object.entries(kept).map(([name, { draft, revision }]) =>
        ChatComposer(h, {
          ...LOOKS[name],
          key: name,
          label: `${name} message`,
          props: { draft, revision, isDisabled: name === "Disabled" },
          headerContext:
            name === "Limited"
              ? Text(h, { type: "supporting" }).children(
                  `${String(serialize(draft).length)} of ${String(LIMIT)}`,
                )
              : undefined,
          onEmit: {
            Edited: (edited) =>
              Message.Edited({
                name,
                draft: edited.draft,
                revision: edited.revision,
              }),
            Submitted: () => undefined,
            Stopped: () => undefined,
            AddedFiles: () => undefined,
            RejectedFiles: () => undefined,
            PastedText: () => undefined,
            Queried: () => undefined,
            AcceptedSuggestion: () => undefined,
          },
        }),
      ),
    ),
});
