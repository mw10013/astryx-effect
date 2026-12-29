import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { AiChat } from "./AiChat.ts";
import code from "./AiChat.ts?raw";
import conversation from "./Conversation.ts?raw";
export const template: Template = {
  slug: "ai-chat",
  name: "AI Chat",
  description:
    "Review code with an assistant and read the design document alongside the conversation.",
  code: [code, `// Conversation.ts\n\n${conversation}`].join("\n"),
  render: (h) => ToastViewport(h, { view: () => AiChat(h, {}) }),
};
