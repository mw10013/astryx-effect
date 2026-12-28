import {
  ChatDictationButton,
  ChatWords,
} from "astryx-effect/ChatDictationButton.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { SegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const LANGUAGES = [
  { value: "en-US", label: "English" },
  { value: "de-DE", label: "German" },
  { value: "es-ES", label: "Spanish" },
];

const Message = UiSchema.TaggedEnum({
  PickedLanguage: { lang: Schema.String },
  Dictated: { words: ChatWords },
  Failed: { message: Schema.String },
});

export const ChatDictationNote = Html.component({
  name: "ChatDictationNote",
  model: Schema.Struct({ lang: Schema.String, note: Schema.String }),
  message: Message,
  restore: false,
}).make({
  init: () => ({ lang: "en-US", note: "Say what the delivery was missing." }),
  update: {
    PickedLanguage: ($, { lang }) => $.evolve({ lang }),
    Dictated: ($, { words }) =>
      words._tag === "Heard" ? $.evolve({ note: words.text }) : $.model,
    Failed: ($, { message }) => $.evolve({ note: message }),
  },
  view: (h, { lang, note }) =>
    VStack(h, { gap: 3, width: "100%", maxWidth: 420 }).children(
      SegmentedControl(
        h,
        {
          key: "language",
          label: "Language",
          props: { value: lang },
          onEmit: {
            Picked: ({ value }) => Message.PickedLanguage({ lang: value }),
          },
        },
        LANGUAGES,
      ),
      HStack(h, { gap: 2, vAlign: "center" }).children(
        ChatDictationButton(h, {
          key: "dictation",
          size: "sm",
          isHiddenWhenUnsupported: false,
          props: { lang, isContinuous: false, hasSounds: true },
          onEmit: {
            Started: () => undefined,
            Dictated: ({ words }) => Message.Dictated({ words }),
            ChangedSpeaking: () => undefined,
            Failed: ({ message }) => Message.Failed({ message }),
            Ended: () => undefined,
          },
        }),
        Text(h, { type: "body" }).attr("role", "status").children(note),
      ),
    ),
});
