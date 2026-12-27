import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Skeleton",
  description:
    "A pulsing placeholder that previews the shape of content while it loads.",
  examples: [
    {
      id: "loading-card",
      title: "Loading card",
      description:
        "Skeletons in the shape of a card, staggered by index into a wave, inside a region marked busy.",
      file: "SkeletonCard",
    },
    {
      id: "radii",
      title: "Radii",
      description: "None, inner, element, container (the default) and full.",
      file: "SkeletonRadii",
    },
  ],
};
