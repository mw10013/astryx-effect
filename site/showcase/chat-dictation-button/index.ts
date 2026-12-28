import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "ChatDictationButton",
  description:
    "A microphone button that writes what someone says. It uses the browser's speech recognition, which Chrome and Safari have; an app can provide its own SpeechRecognition service.",
  examples: [
    {
      id: "composer",
      title: "In a composer",
      description:
        "Words that may still change are gray and replace each other at the caret. Type or send while you talk: the rest of an utterance you edited or sent is ignored.",
      file: "ChatDictationInComposer",
    },
    {
      id: "note",
      title: "On its own",
      description:
        "Without a composer, the app reads the words of each Dictated event. This one listens for one sentence, in the language you choose, with sounds.",
      file: "ChatDictationNote",
    },
  ],
};
