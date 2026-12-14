import type { Showcase } from "#site/showcase.ts";

import { InfoTipFieldLabel } from "./examples/InfoTipFieldLabel.ts";
import infoTipFieldLabelCode from "./examples/InfoTipFieldLabel.ts?raw";
import { InfoTipMetric } from "./examples/InfoTipMetric.ts";
import infoTipMetricCode from "./examples/InfoTipMetric.ts?raw";
import { InfoTipSizes } from "./examples/InfoTipSizes.ts";
import infoTipSizesCode from "./examples/InfoTipSizes.ts?raw";

export const showcase: Showcase = {
  slug: "info-tip",
  name: "InfoTip",
  description:
    "A small info button whose help shows on hover or keyboard focus and stays open after a press, for field help and metric definitions.",
  examples: [
    {
      id: "field-label",
      title: "Beside a field label",
      description:
        "A press pins the help until Escape, a second press, a press outside or focus leaving; `label` names the button.",
      code: infoTipFieldLabelCode,
      render: (h) => InfoTipFieldLabel(h, {}),
    },
    {
      id: "metric",
      title: "Beside a metric",
      description: "The definition of a number, at the smallest size.",
      code: infoTipMetricCode,
      render: (h) => InfoTipMetric(h, {}),
    },
    {
      id: "sizes",
      title: "Sizes",
      description:
        "12, 16, 20 and 24 px icons; two tips under one parent each take a key.",
      code: infoTipSizesCode,
      render: (h) => InfoTipSizes(h, {}),
    },
  ],
};
