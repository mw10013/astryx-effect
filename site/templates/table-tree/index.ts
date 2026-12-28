import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import repositoryCode from "./repository.ts?raw";
import { TableTree } from "./TableTree.ts";
import code from "./TableTree.ts?raw";

export const template: Template = {
  slug: "table-tree",
  name: "Table - Tree",
  description:
    "A repository's files as a tree table whose folders show the newest commit inside them, with search, breadcrumbs, a README and an about panel.",
  code: `${code}\n// repository.ts\n\n${repositoryCode}`,
  render: (h) => ToastViewport(h, { view: () => TableTree(h, {}) }),
};
