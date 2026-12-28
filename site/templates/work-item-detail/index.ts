import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { WorkItemDetail } from "./WorkItemDetail.ts";
import code from "./WorkItemDetail.ts?raw";

export const template: Template = {
  slug: "work-item-detail",
  name: "Content - Work Item Detail",
  description:
    "A single task: a header whose status, priority, assignee and labels edit in place, then its description, subtasks with progress, attachments and activity, beside a details rail that follows the fields.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => WorkItemDetail(h, {}) }),
};
