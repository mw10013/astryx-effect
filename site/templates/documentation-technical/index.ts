import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { DocumentationTechnical } from "./DocumentationTechnical.ts";
import code from "./DocumentationTechnical.ts?raw";

export const template: Template = {
  slug: "documentation-technical",
  name: "Documentation - Technical",
  description:
    "A getting started guide: prerequisites, install steps with code to copy, a prompt for an AI assistant, and an outline that follows the section being read.",
  code,
  render: (h) =>
    ToastViewport(h, { view: () => DocumentationTechnical(h, {}) }),
};
