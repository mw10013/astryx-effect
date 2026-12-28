import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { Ide } from "./Ide.ts";
import code from "./Ide.ts?raw";

export const template: Template = {
  slug: "ide",
  name: "IDE",
  description:
    "Explore a file tree, code, terminal and properties in a workspace with three resizable panels.",
  code,
  render: (h) => ToastViewport(h, { view: () => Ide(h, {}) }),
};
