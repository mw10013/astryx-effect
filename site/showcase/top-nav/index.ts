import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "TopNav",
  description:
    "A navigation landmark across the top of an app: a TopNavHeading, TopNavItems after it and controls at the end. It wraps its end to a second line when the row runs out.",
  examples: [
    {
      id: "heading-links",
      title: "Linked heading",
      description:
        "Follow the links on each line or open the menu from its own button.",
      file: "TopNavHeadingLinks",
    },
    {
      id: "bar",
      title: "Heading, items and end content",
      description:
        "A linked heading with a logo, the current page selected, and the account and Sign out at the end.",
      file: "TopNavBar",
    },
    {
      id: "heading-menu",
      title: "Heading menu",
      description:
        "The whole heading opens a NavHeadingMenu of links, a product switcher; the panel covers the heading and repeats it, and picking a row closes it.",
      file: "TopNavHeadingMenu",
    },
  ],
};
