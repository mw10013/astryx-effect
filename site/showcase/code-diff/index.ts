import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "CodeDiff",
  description: "Review changes to one file in a single column or side by side.",
  examples: [
    {
      id: "review",
      title: "Review a retry policy",
      description:
        "Compare both versions of the policy and select a changed line to leave a note.",
      file: "CodeDiffReview",
    },
    {
      id: "large",
      title: "Large changes",
      description:
        "Large diffs start folded. Show full diff renders the changed lines on demand.",
      file: "CodeDiffLarge",
    },
  ],
};
