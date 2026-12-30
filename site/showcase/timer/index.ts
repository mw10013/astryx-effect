import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Timer",
  description: "An elapsed duration with a machine-readable value.",
  examples: [
    { id: "elapsed", title: "Elapsed and clock formats", file: "TimerFormats" },
  ],
};
