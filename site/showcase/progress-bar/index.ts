import type { Showcase } from "#site/showcase.ts";

import { ProgressBarIndeterminate } from "./examples/ProgressBarIndeterminate.ts";
import progressBarIndeterminateCode from "./examples/ProgressBarIndeterminate.ts?raw";
import { ProgressBarMarks } from "./examples/ProgressBarMarks.ts";
import progressBarMarksCode from "./examples/ProgressBarMarks.ts?raw";
import { ProgressBarUpload } from "./examples/ProgressBarUpload.ts";
import progressBarUploadCode from "./examples/ProgressBarUpload.ts?raw";
import { ProgressBarVariants } from "./examples/ProgressBarVariants.ts";
import progressBarVariantsCode from "./examples/ProgressBarVariants.ts?raw";

export const showcase: Showcase = {
  slug: "progress-bar",
  name: "ProgressBar",
  description:
    "How far a task has got, or that it is running, with a label and the value beside it.",
  examples: [
    {
      id: "upload",
      title: "Value",
      description:
        "The value lives in the Model; the fill slides to it and the value label follows.",
      code: progressBarUploadCode,
      render: (h) => ProgressBarUpload(h, {}),
    },
    {
      id: "indeterminate",
      title: "Indeterminate",
      description:
        "A null value is indeterminate: the fill slides along the track until a value arrives.",
      code: progressBarIndeterminateCode,
      render: (h) => ProgressBarIndeterminate(h, {}),
    },
    {
      id: "marks",
      title: "Value text and marks",
      description:
        "valueText describes the value in the caller's words; marks draw targets on the track.",
      code: progressBarMarksCode,
      render: (h) => ProgressBarMarks(h, {}),
    },
    {
      id: "variants",
      title: "Variants",
      description:
        "Accent, success, warning and error fills, and a disabled bar for a canceled task.",
      code: progressBarVariantsCode,
      render: (h) => ProgressBarVariants(h, {}),
    },
  ],
};
