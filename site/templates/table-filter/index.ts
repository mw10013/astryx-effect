import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import filterBarCode from "./filterBar.ts?raw";
import jobDetailsCode from "./jobDetails.ts?raw";
import jobsCode from "./jobs.ts?raw";
import lookCode from "./look.ts?raw";
import modelCode from "./model.ts?raw";
import savedViewsCode from "./savedViews.ts?raw";
import { TableFilter } from "./TableFilter.ts";
import code from "./TableFilter.ts?raw";
import viewOptionsCode from "./viewOptions.ts?raw";

const files = {
  "model.ts": modelCode,
  "filterBar.ts": filterBarCode,
  "viewOptions.ts": viewOptionsCode,
  "savedViews.ts": savedViewsCode,
  "jobDetails.ts": jobDetailsCode,
  "look.ts": lookCode,
  "jobs.ts": jobsCode,
};

export const template: Template = {
  slug: "table-filter",
  name: "Table - Filter",
  description:
    "Service jobs under a row of filters that folds to fit, with an advanced search, saved views, view options, bulk actions and a details panel.",
  code: [
    code,
    ...Object.entries(files).map(([name, text]) => `// ${name}\n\n${text}`),
  ].join("\n"),
  render: (h) => ToastViewport(h, { view: () => TableFilter(h, {}) }),
};
