import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { LoginCard } from "./LoginCard.ts";
import code from "./LoginCard.ts?raw";

export const template: Template = {
  slug: "login-card",
  name: "Login - Card",
  description:
    "A sign-in card with an inline password error, Apple and Google sign-in, and links to sign up and the terms.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => LoginCard(h, {}) }),
};
