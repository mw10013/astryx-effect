import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "AppShell",
  description:
    "The page's frame: a skip link, a header for the top nav and announcements, a side nav, and the main region. This site is drawn in one.",
  examples: [
    {
      id: "custom-mobile-navigation",
      title: "Custom mobile navigation",
      description:
        "At widths below 1024px, the menu in the main region opens a drawer with its own heading and links.",
      file: "AppShellCustomMobileNav",
    },
    {
      id: "focus-mode",
      title: "Focus mode",
      description: "Hide both navigation regions while keeping them mounted.",
      file: "AppShellFocusMode",
    },
    {
      id: "top-nav",
      title: "Top nav",
      description:
        "A shell framed at 320px with a top nav of links; a real app lets it fill the viewport.",
      file: "AppShellTopNav",
    },
    {
      id: "banner",
      title: "Banner and section variant",
      description:
        "A system-wide banner above the top nav, on the section variant, whose header is divided from the content.",
      file: "AppShellBanner",
    },
    {
      id: "side-nav",
      title: "Side nav",
      description:
        "A side nav beside the content, under the top nav. Pick a page to move the selection. Below 768px the side nav moves into a drawer that the menu button opens. The app holds whether it is open, and closes it on a pick.",
      file: "AppShellSideNav",
    },
  ],
};
