import type { Showcase } from "#site/showcase.ts";

import { BadgeIcon } from "./examples/BadgeIcon.ts";
import badgeIconCode from "./examples/BadgeIcon.ts?raw";
import { BadgeStatus } from "./examples/BadgeStatus.ts";
import badgeStatusCode from "./examples/BadgeStatus.ts?raw";
import { BadgeVariants } from "./examples/BadgeVariants.ts";
import badgeVariantsCode from "./examples/BadgeVariants.ts?raw";

export const showcase: Showcase = {
  slug: "badge",
  name: "Badge",
  description:
    "A one-line pill for a status or a category, with an optional leading icon.",
  examples: [
    {
      id: "variants",
      title: "Variants",
      description:
        "Solid semantic variants for a status, and tinted colors for a category.",
      code: badgeVariantsCode,
      render: (h) => BadgeVariants(h, {}),
    },
    {
      id: "icon",
      title: "Icon",
      description: "An icon before the label.",
      code: badgeIconCode,
      render: (h) => BadgeIcon(h, {}),
    },
    {
      id: "status",
      title: "Live status",
      description:
        "A count in a button that reading clears, and an order's status that changes when it is fulfilled.",
      code: badgeStatusCode,
      render: (h) => BadgeStatus(h, {}),
    },
  ],
};
