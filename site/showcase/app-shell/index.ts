import type { Showcase } from "#site/showcase.ts";

import { AppShellBanner } from "./examples/AppShellBanner.ts";
import appShellBannerCode from "./examples/AppShellBanner.ts?raw";
import { AppShellTopNav } from "./examples/AppShellTopNav.ts";
import appShellTopNavCode from "./examples/AppShellTopNav.ts?raw";

export const showcase: Showcase = {
  slug: "app-shell",
  name: "AppShell",
  description:
    "The page's frame: a skip link, a header for the top nav and announcements, and the main region. This site is drawn in one.",
  examples: [
    {
      id: "top-nav",
      title: "Top nav",
      description:
        "A shell framed at 320px with a top nav of links; a real app lets it fill the viewport.",
      code: appShellTopNavCode,
      render: (h) => AppShellTopNav(h, {}),
    },
    {
      id: "banner",
      title: "Banner and section variant",
      description:
        "A system-wide banner above the top nav, on the section variant, whose header is divided from the content.",
      code: appShellBannerCode,
      render: (h) => AppShellBanner(h, {}),
    },
  ],
};
