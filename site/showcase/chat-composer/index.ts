import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "ChatComposer",
  description:
    "Where a message is written: text with tokens, suggestions, files and a button that sends or stops. The app holds the draft.",
  examples: [
    {
      id: "assistant",
      title: "With an assistant",
      description:
        "Type @ for people or / for commands, paste a long text, or drop a file on it. The arrow keys bring sent messages back, and the button stops the answer.",
      file: "ChatComposerAssistant",
    },
    {
      id: "search",
      title: "Suggestions from a search",
      description:
        "renderSuggestion draws the rows. The rows of an earlier query stay until the last one is answered, but cannot be picked.",
      file: "ChatComposerSearch",
    },
    {
      id: "states",
      title: "Frames and states",
      description:
        "A border instead of a shadow, compact density, a status that is announced, a limit the app keeps by refusing an edit, and a disabled composer.",
      file: "ChatComposerStates",
    },
  ],
};
