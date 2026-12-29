import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import inventory from "./Inventory.ts?raw";
import { ThemeShowcase } from "./ThemeShowcase.ts";
import code from "./ThemeShowcase.ts?raw";
export const template: Template = {
  slug: "theme-showcase",
  name: "Theme Showcase",
  description:
    "Compare storefront, checkout, chat and inventory controls in one theme.",
  code: [code, `// Inventory.ts\n\n${inventory}`].join("\n"),
  render: (h) => ToastViewport(h, { view: () => ThemeShowcase(h, {}) }),
};
