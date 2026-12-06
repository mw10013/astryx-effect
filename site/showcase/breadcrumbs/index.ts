import type { Showcase } from "#site/showcase.ts";

import { BreadcrumbsFolders } from "./examples/BreadcrumbsFolders.ts";
import breadcrumbsFoldersCode from "./examples/BreadcrumbsFolders.ts?raw";
import { BreadcrumbsTrail } from "./examples/BreadcrumbsTrail.ts";
import breadcrumbsTrailCode from "./examples/BreadcrumbsTrail.ts?raw";

export const showcase: Showcase = {
  slug: "breadcrumbs",
  name: "Breadcrumbs",
  description:
    "A trail of links from the root to the current page, in a navigation landmark.",
  examples: [
    {
      id: "trail",
      title: "Trail",
      description:
        "Links up to the current page, which is the last item; the supporting variant is smaller, with its own separator.",
      code: breadcrumbsTrailCode,
      render: (h) => BreadcrumbsTrail(h, {}),
    },
    {
      id: "folders",
      title: "Buttons and a menu",
      description:
        "Items that press a message, and the folders above folded into a menu that the model opens.",
      code: breadcrumbsFoldersCode,
      render: (h) => BreadcrumbsFolders(h, {}),
    },
  ],
};
