import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { Documentation } from "./Documentation.ts";
import code from "./Documentation.ts?raw";

export const template: Template = {
  slug: "documentation",
  name: "Content - Documentation Catalog",
  description:
    "Reference landing that is pure wayfinding: a banner above a grid of category cards linking into sections, with no article content on the page itself.",
  code,
  render: (h) => ToastViewport(h, { view: () => Documentation(h, {}) }),
};
