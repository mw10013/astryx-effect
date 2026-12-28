import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { DocumentationDesign } from "./DocumentationDesign.ts";
import code from "./DocumentationDesign.ts?raw";

export const template: Template = {
  slug: "documentation-design",
  name: "Documentation - Design",
  description:
    "One component of a design system: its preview, when to use it, best practices, and examples with their code, beside an outline that follows the section being read.",
  code,
  render: (h) => ToastViewport(h, { view: () => DocumentationDesign(h, {}) }),
};
