import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { ShellSideNav } from "./ShellSideNav.ts";
import code from "./ShellSideNav.ts?raw";

export const template: Template = {
  slug: "shell-side-nav",
  name: "Shell - Left Sidebar",
  description:
    "An AI assistant's app shell: a collapsible, resizable side nav of workspaces and conversations beside a chat.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => ShellSideNav(h, {}) }),
};
