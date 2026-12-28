import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Meter",
  description:
    "An amount within a known range, such as storage used. Use ProgressBar for a task that moves toward done.",
  examples: [
    {
      id: "storage",
      title: "Storage",
      description:
        "valueText says the amount in the caller's words, and a mark shows where the free plan ends.",
      file: "MeterStorage",
    },
    {
      id: "variants",
      title: "Variants",
      description: "The app picks the color that fits the amount.",
      file: "MeterVariants",
    },
  ],
};
