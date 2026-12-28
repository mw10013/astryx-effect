import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { TableGrouped } from "./TableGrouped.ts";
import code from "./TableGrouped.ts?raw";
import tasksCode from "./tasks.ts?raw";

export const template: Template = {
  slug: "table-grouped",
  name: "Table - Grouped",
  description:
    "An issue tracker: rows grouped by status, priority, project or assignee, a search that filters them, a details panel you can resize, and actions on every row.",
  code: `${code}\n// tasks.ts\n\n${tasksCode}`,
  render: (h) => ToastViewport(h, { view: () => TableGrouped(h, {}) }),
};
