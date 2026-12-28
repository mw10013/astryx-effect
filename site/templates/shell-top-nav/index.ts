import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { ShellTopNav } from "./ShellTopNav.ts";
import code from "./ShellTopNav.ts?raw";

export const template: Template = {
  slug: "shell-top-nav",
  name: "Shell - Top Navigation",
  description:
    "A storefront's app shell: a top nav with two mega menus, search, sign-in and checkout, over a page of placeholder cards.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => ShellTopNav(h, {}) }),
};
