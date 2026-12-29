import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Carousel",
  description:
    "A horizontal strip with scroll buttons and optional snap points.",
  examples: [
    {
      id: "releases",
      title: "Release milestones",
      description:
        "Page through releases or focus the strip and use the arrow keys.",
      file: "CarouselReleases",
    },
  ],
};
