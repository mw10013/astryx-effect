import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { ShellNav } from "./ShellNav.ts";
import code from "./ShellNav.ts?raw";

export const template: Template = {
  slug: "shell-nav",
  name: "Shell - Top Nav + Left Sidebar",
  description:
    "A code editor's app shell: a menu bar with command-palette search over a resizable file tree and an editor.",
  code,
  render: (h) => ToastViewport(h, { view: () => ShellNav(h, {}) }),
};
