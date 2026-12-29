import { SideNav } from "astryx-effect/SideNav.ts";
import { SideNavHeading } from "astryx-effect/SideNavHeading.ts";
import type * as Html from "effect/ui/html/Html";

export const SideNavHeadingLinks = <M>(h: Html.H<M>) =>
  SideNav(h, {
    header: SideNavHeading(h, {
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
