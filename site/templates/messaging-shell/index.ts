import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { MessagingShell } from "./MessagingShell.ts";
import code from "./MessagingShell.ts?raw";
export const template: Template = {
  slug: "messaging-shell",
  name: "Messaging Shell",
  description:
    "Switch between channels and direct messages, then reply in a thread.",
  code,
  render: (h) => ToastViewport(h, { view: () => MessagingShell(h, {}) }),
};
