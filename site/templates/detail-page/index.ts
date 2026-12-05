import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import { DetailPage } from "./DetailPage.ts";
import code from "./DetailPage.ts?raw";

export const template: Template = {
  slug: "detail-page",
  name: "Content - Order Detail",
  description:
    "A single order in two columns: a summary header with status and actions, its line items, an invoice that sums them and an activity timeline, beside a panel of notes, customer details and fraud analysis.",
  code,
  // The page shows toasts, so it sits inside a ToastViewport.
  render: (h) => ToastViewport(h, { view: () => DetailPage(h, {}) }),
};
