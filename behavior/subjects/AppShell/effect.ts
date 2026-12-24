import * as stylex from "@stylexjs/stylex";

import { AppShell } from "#astryx-effect/AppShell.ts";
import { Banner } from "#astryx-effect/Banner.ts";
import { SideNav } from "#astryx-effect/SideNav.ts";
import { SideNavItem } from "#astryx-effect/SideNavItem.ts";
import { TopNav } from "#astryx-effect/TopNav.ts";
import { TopNavItem } from "#astryx-effect/TopNavItem.ts";
import type { DrawField } from "#behavior/effect.ts";

const styles = stylex.create({
  frame: { height: 480, width: "100%", gridColumn: "1 / -1" },
});

export const draw: DrawField = (h, field) => {
  const isInTopNav = field.variant === "both";
  return AppShell(h, {
    xstyle: styles.frame,
    banner: field.decorations.includes("banner")
      ? Banner(h, { status: "warning", title: "Maintenance on Sunday" })
      : undefined,
    topNav: isInTopNav
      ? (renderMode) =>
          TopNav(h, {
            renderMode,
            heading: "Acme",
            startContent: TopNavItem(h, {
              label: "Inbox",
              href: "/inbox",
              renderMode,
            }),
          })
      : undefined,
    sideNav: (renderMode) =>
      SideNav(h, {
        renderMode,
        topContent: h.p
          .attr("data-behavior-text", "")
          .children("Mail for the whole team."),
        children: [
          !isInTopNav && SideNavItem(h, { label: "Inbox", href: "/inbox" }),
          SideNavItem(h, { label: "Compose" }).on(
            "click",
            field.did("own:compose"),
          ),
          SideNavItem(h, {
            label: "Reports",
            collapsible: {
              key: "reports",
              props: { open: false },
              onEmit: {
                Toggled: () => field.did("own:reports"),
                Settled: () => undefined,
              },
            },
            children: SideNavItem(h, { label: "Weekly", href: "/weekly" }),
          }),
        ],
      }),
    children: h.input.attr("type", "text").attr("aria-label", "Search mail"),
  });
};
