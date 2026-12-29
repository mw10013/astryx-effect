import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { AiChatLanding } from "./AiChatLanding.ts";
import code from "./AiChatLanding.ts?raw";
export const template: Template = {
  slug: "ai-chat-landing",
  name: "AI Chat Landing",
  description:
    "Start a conversation with suggested prompts, files, mentions and commands.",
  code,
  render: (h) => ToastViewport(h, { view: () => AiChatLanding(h, {}) }),
};
