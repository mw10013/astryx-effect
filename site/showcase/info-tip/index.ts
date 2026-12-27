import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "InfoTip",
  description:
    "A small info button whose help shows on hover or keyboard focus and stays open after a press, for field help and metric definitions.",
  examples: [
    {
      id: "field-label",
      title: "Beside a field label",
      description:
        "A press pins the help until Escape, a second press, a press outside or focus leaving; `label` names the button.",
      file: "InfoTipFieldLabel",
    },
    {
      id: "metric",
      title: "Beside a metric",
      description: "The definition of a number, at the smallest size.",
      file: "InfoTipMetric",
    },
    {
      id: "sizes",
      title: "Sizes",
      description:
        "12, 16, 20 and 24 px icons; two tips under one parent each take a key.",
      file: "InfoTipSizes",
    },
  ],
};
