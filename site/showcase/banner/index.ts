import type { Showcase } from "#site/showcase.ts";

import { BannerDetails } from "./examples/BannerDetails.ts";
import bannerDetailsCode from "./examples/BannerDetails.ts?raw";
import { BannerDismiss } from "./examples/BannerDismiss.ts";
import bannerDismissCode from "./examples/BannerDismiss.ts?raw";
import { BannerStatuses } from "./examples/BannerStatuses.ts";
import bannerStatusesCode from "./examples/BannerStatuses.ts?raw";

export const showcase: Showcase = {
  slug: "banner",
  name: "Banner",
  description:
    "A status message with a title, an optional description and actions, colored by its status.",
  examples: [
    {
      id: "statuses",
      title: "Statuses",
      description:
        "Info, success, warning and error, each with its own icon and color; role alert marks the urgent one.",
      code: bannerStatusesCode,
      render: (h) => BannerStatuses(h, {}),
    },
    {
      id: "dismiss",
      title: "Actions and dismissal",
      description:
        "Buttons in endContent; the model holds whether the banner was dismissed.",
      code: bannerDismissCode,
      render: (h) => BannerDismiss(h, {}),
    },
    {
      id: "details",
      title: "Details and containers",
      description:
        "children draw below the header, and a section container has square corners.",
      code: bannerDetailsCode,
      render: (h) => BannerDetails(h, {}),
    },
  ],
};
