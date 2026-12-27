import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "VisuallyHidden",
  description: "Content a screen reader reads that takes no space on screen.",
  examples: [
    {
      id: "link",
      title: "Link context",
      description:
        "The link reads “Read more about pricing” to a screen reader; the hidden words take no space.",
      file: "VisuallyHiddenLink",
    },
    {
      id: "live-region",
      title: "Live region",
      description:
        "A hidden `aria-live` region announces each save without drawing anything.",
      file: "VisuallyHiddenLiveRegion",
    },
  ],
};
