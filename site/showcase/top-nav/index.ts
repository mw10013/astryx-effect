import type { Showcase } from "#site/showcase.ts";

import { TopNavBar } from "./examples/TopNavBar.ts";
import topNavBarCode from "./examples/TopNavBar.ts?raw";
import { TopNavHeadingMenu } from "./examples/TopNavHeadingMenu.ts";
import topNavHeadingMenuCode from "./examples/TopNavHeadingMenu.ts?raw";

export const showcase: Showcase = {
  slug: "top-nav",
  name: "TopNav",
  description:
    "A navigation landmark across the top of an app: a TopNavHeading, TopNavItems after it and controls at the end. It wraps its end to a second line when the row runs out.",
  examples: [
    {
      id: "bar",
      title: "Heading, items and end content",
      description:
        "A linked heading with a logo, the current page selected, and the account and Sign out at the end.",
      code: topNavBarCode,
      render: (h) => TopNavBar(h, {}),
    },
    {
      id: "heading-menu",
      title: "Heading menu",
      description:
        "The whole heading opens a NavHeadingMenu of links, a product switcher; the panel covers the heading and repeats it, and picking a row closes it.",
      code: topNavHeadingMenuCode,
      render: (h) => TopNavHeadingMenu(h, {}),
    },
  ],
};
