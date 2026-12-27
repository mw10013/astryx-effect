import { ProgressBar } from "astryx-effect/ProgressBar.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const ProgressBarMarks = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 6, width: "100%", maxWidth: 360 }).children(
    ProgressBar(h, {
      key: "disk",
      label: "Disk usage",
      hasValueLabel: true,
      variant: "neutral",
      props: {
        value: 3.2,
        max: 5,
        valueText: "3.2 GB of 5 GB",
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
      props: { value: 45 },
    }),
  );
