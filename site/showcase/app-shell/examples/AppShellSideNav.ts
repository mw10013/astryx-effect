import * as stylex from "@stylexjs/stylex";
import { AppShell } from "astryx-effect/AppShell.ts";
import { Card } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { SideNav } from "astryx-effect/SideNav.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PAGES = ["Inbox", "Drafts", "Sent", "Archive"] as const;

const Page = Schema.Literals(PAGES);

const AppShellSideNavMessage = UiSchema.TaggedEnum({
  Picked: { page: Page },
  RequestedOpenNav: {},
  RequestedCloseNav: {},
});

const styles = stylex.create({ frame: { height: 360 } });

export const AppShellSideNav = Html.component({
  name: "AppShellSideNav",
  model: Schema.Struct({ page: Page, isNavOpen: Schema.Boolean }),
  message: AppShellSideNavMessage,
}).make({
  init: () => ({ page: "Inbox" as const, isNavOpen: false }),
  update: {
    Picked: ($, { page }) => $.evolve({ page: () => page, isNavOpen: false }),
    RequestedOpenNav: ($) => $.evolve({ isNavOpen: true }),
    RequestedCloseNav: ($) => $.evolve({ isNavOpen: false }),
  },
  view: (h, model) =>
    Card(h, { padding: 0, width: 720 }).children(
      AppShell(h, {
        xstyle: styles.frame,
        contentPadding: 6,
        topNav: (renderMode) =>
          renderMode.startsWith("drawer")
            ? undefined
            : HStack(h, { paddingInline: 4, paddingBlock: 3 }).children(
                Text(h, { type: "label", weight: "semibold" }).children("Acme"),
              ),
        sideNav: (renderMode) =>
          SideNav(h, {
            renderMode,
            children: PAGES.map((page) =>
              SideNavItem(h, {
                label: page,
                href: `#${page}`,
                isSelected: page === model.page,
              }).on("click", AppShellSideNavMessage.Picked({ page }), {
                preventDefault: true,
              }),
            ),
          }),
        mobileNav: {
          props: { open: model.isNavOpen },
          onEmit: {
            RequestedOpen: () => AppShellSideNavMessage.RequestedOpenNav(),
            RequestedClose: () => AppShellSideNavMessage.RequestedCloseNav(),
          },
        },
        children: Text(h, { color: "secondary" }).children(
          `${model.page}: the side nav sits beside the content, which the elevated variant raises with a rounded corner.`,
        ),
      }),
    ),
});
