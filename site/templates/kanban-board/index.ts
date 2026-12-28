import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { KanbanBoard } from "./KanbanBoard.ts";
import code from "./KanbanBoard.ts?raw";

export const template: Template = {
  slug: "kanban-board",
  name: "Kanban Board",
  description:
    "Move sprint tasks between four status columns by dragging, using the keyboard or choosing a menu action.",
  code,
  render: (h) => ToastViewport(h, { view: () => KanbanBoard(h, {}) }),
};
