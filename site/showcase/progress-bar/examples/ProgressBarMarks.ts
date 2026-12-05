import { ProgressBar } from "astryx-effect/ProgressBar.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const ProgressBarMarks = Html.component({
  name: "ProgressBarMarks",
  model: Schema.Struct({ used: Schema.Number, raised: Schema.Number }),
  message: Schema.Never,
}).make({
  init: () => ({ used: 3.2, raised: 45 }),
  update: ($) => $.model,
  view: (h, model) =>
    VStack(h, { gap: 6, width: "100%", maxWidth: 360 }).children(
      ProgressBar(h, {
        key: "disk",
        label: "Disk usage",
        hasValueLabel: true,
        variant: "neutral",
        props: {
          value: model.used,
          max: 5,
          valueText: `${String(model.used)} GB of 5 GB`,
        },
      }),
      ProgressBar(h, {
        key: "fundraiser",
        label: "Fundraiser",
        hasValueLabel: true,
        marks: [
          { value: 25, label: "First milestone" },
          { value: 80, label: "Goal" },
        ],
        props: { value: model.raised },
      }),
    ),
});
