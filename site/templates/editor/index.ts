import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { Editor } from "./Editor.ts";
import code from "./Editor.ts?raw";

export const template: Template = {
  slug: "editor",
  name: "Page Editor",
  description:
    "Add and arrange blocks, edit their properties and preview the page at desktop, tablet and phone widths.",
  code,
  render: (h) => ToastViewport(h, { view: () => Editor(h, {}) }),
};
