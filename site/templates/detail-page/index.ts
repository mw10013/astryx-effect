import type { Template } from "#site/templates.ts";

import { DetailPage } from "./DetailPage.ts";
import code from "./DetailPage.ts?raw";

export const template: Template = {
  slug: "detail-page",
  name: "Order detail",
  description:
    "A single order in two columns: a summary header with status and actions, its line items, an invoice that sums them and an activity timeline, beside a panel of notes, customer details and fraud analysis.",
  code,
  render: (h) => DetailPage(h, {}),
};
