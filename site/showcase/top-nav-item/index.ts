import type { Showcase } from "#site/showcase.ts";

import { TopNavItemBar } from "./examples/TopNavItemBar.ts";
import topNavItemBarCode from "./examples/TopNavItemBar.ts?raw";
import { TopNavItemDisabled } from "./examples/TopNavItemDisabled.ts";
import topNavItemDisabledCode from "./examples/TopNavItemDisabled.ts?raw";
import { TopNavItemIcons } from "./examples/TopNavItemIcons.ts";
import topNavItemIconsCode from "./examples/TopNavItemIcons.ts?raw";

export const showcase: Showcase = {
  slug: "top-nav-item",
  name: "TopNavItem",
  description: "A link in a top bar, with the current page filled in neutral.",
  examples: [
    {
      id: "bar",
      title: "Top bar",
      description:
        "A nav of links; a click selects one in the model and marks it aria-current.",
      code: topNavItemBarCode,
      render: (h) => TopNavItemBar(h, {}),
    },
    {
      id: "icons",
      title: "Icons",
      description:
        "An icon before the label, or only the icon, named by its label.",
      code: topNavItemIconsCode,
      render: (h) => TopNavItemIcons(h, {}),
    },
    {
      id: "disabled",
      title: "Disabled",
      description:
        "A disabled item drops its href and keeps its tab stop, as Astryx's does.",
      code: topNavItemDisabledCode,
      render: (h) => TopNavItemDisabled(h, {}),
    },
  ],
};
