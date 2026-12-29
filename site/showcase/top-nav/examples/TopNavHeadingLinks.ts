import { TopNav } from "astryx-effect/TopNav.ts";
import { TopNavHeading } from "astryx-effect/TopNavHeading.ts";
import type * as Html from "effect/ui/html/Html";

export const TopNavHeadingLinks = <M>(h: Html.H<M>) =>
  TopNav(h, {
    heading: TopNavHeading(h, {
      superheading: "Acme Suite",
      superheadingHref: "#suite",
      heading: "Analytics",
      headingHref: "#analytics",
      subheading: "Weekly reports",
      subheadingHref: "#reports",
      menu: {
        closeOnClick: true,
        items: [
          { label: "Dashboard", href: "#dashboard" },
          { label: "Manage access", href: "#access" },
        ],
      },
    }),
  });
