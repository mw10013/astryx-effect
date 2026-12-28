import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { FileExplorer } from "./FileExplorer.ts";
import code from "./FileExplorer.ts?raw";

export const template: Template = {
  slug: "file-explorer",
  name: "File Explorer",
  description:
    "Browse folders in adjacent columns and inspect the selected file’s metadata.",
  code,
  render: (h) => ToastViewport(h, { view: () => FileExplorer(h, {}) }),
};
