import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "ChatLayout",
  description:
    "A whole chat: messages that stay at the newest one while the reader is there, and a composer docked under them.",
  examples: [
    {
      id: "assistant",
      title: "With an assistant",
      description:
        "Send a question from the ChatComposer. The answer stays in view as it streams in and as the draft grows; scroll up and it stops following, until you are back at the end.",
      file: "ChatLayoutAssistant",
    },
    {
      id: "team",
      title: "Between people",
      description:
        "Scroll up: older messages are added above the one you are reading, and a new one shows on the button instead of moving you.",
      file: "ChatLayoutTeam",
    },
    {
      id: "conversations",
      title: "Several conversations",
      description:
        "Another conversationId opens at its end. The pinned message comes to the top with ScrollChatToMessage.",
      file: "ChatLayoutConversations",
    },
    {
      id: "empty",
      title: "Before the first message",
      description: "emptyState shows while there is no list, here spacious.",
      file: "ChatLayoutEmpty",
    },
  ],
};
