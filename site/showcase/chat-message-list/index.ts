import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "ChatMessageList",
  description:
    "A conversation: messages and their bubbles, metadata, tool calls, tokens, streamed text and system lines.",
  examples: [
    {
      id: "assistant",
      title: "With an assistant",
      description:
        "ChatTokenizedText draws the mention, ChatToolCalls what the assistant ran, and ghost bubbles keep Markdown and code in line with the text.",
      file: "ChatAssistant",
    },
    {
      id: "streaming",
      title: "Streaming",
      description:
        "StreamingText reveals bursts at a steady pace. While isStreaming, a screen reader waits, then reads the whole answer.",
      file: "ChatStreaming",
    },
    {
      id: "team",
      title: "Between people",
      description:
        "group tightens the corners of one sender's bubbles, metadata carries a status, and Linkify finds the links and issue numbers.",
      file: "ChatTeam",
    },
    {
      id: "tool-calls",
      title: "Tool calls",
      description:
        "Several calls fold under the latest one. A call with a resultDetail opens to it, and a failed one says why.",
      file: "ChatToolCallStates",
    },
    {
      id: "older",
      title: "Older messages",
      description:
        "Scroll up: reaching the top asks for older messages, which are added without being announced.",
      file: "ChatOlderHistory",
    },
    {
      id: "density",
      title: "Density",
      description:
        "The list hands its density to every message, and a message can have its own.",
      file: "ChatDensities",
    },
  ],
};
