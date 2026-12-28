import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { CanvasEditor } from "./CanvasEditor.ts";
import code from "./CanvasEditor.ts?raw";
import inspector from "./Inspector.ts?raw";
import model from "./model.ts?raw";
export const template: Template = {
  slug: "canvas-editor",
  name: "Canvas Editor",
  description:
    "Edit a Salzburg poster with a layer tree, resizable properties panel and zoom controls.",
  code: [
    code,
    `// model.ts\n\n${model}`,
    `// Inspector.ts\n\n${inspector}`,
  ].join("\n"),
  render: (h) => ToastViewport(h, { view: () => CanvasEditor(h, {}) }),
};
