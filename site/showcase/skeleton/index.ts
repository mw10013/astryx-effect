import type { Showcase } from "#site/showcase.ts";

import { SkeletonCard } from "./examples/SkeletonCard.ts";
import skeletonCardCode from "./examples/SkeletonCard.ts?raw";
import { SkeletonRadii } from "./examples/SkeletonRadii.ts";
import skeletonRadiiCode from "./examples/SkeletonRadii.ts?raw";

export const showcase: Showcase = {
  slug: "skeleton",
  name: "Skeleton",
  description:
    "A pulsing placeholder that previews the shape of content while it loads.",
  examples: [
    {
      id: "loading-card",
      title: "Loading card",
      description:
        "Skeletons in the shape of a card, staggered by index into a wave, inside a region marked busy.",
      code: skeletonCardCode,
      render: (h) => SkeletonCard(h, {}),
    },
    {
      id: "radii",
      title: "Radii",
      description: "None, inner, element, container (the default) and full.",
      code: skeletonRadiiCode,
      render: (h) => SkeletonRadii(h, {}),
    },
  ],
};
