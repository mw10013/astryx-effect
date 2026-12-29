import { AppShell } from "astryx-effect/AppShell.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { SideNav } from "astryx-effect/SideNav.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import { TopNav } from "astryx-effect/TopNav.ts";
import { TopNavItem } from "astryx-effect/TopNavItem.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Message = UiSchema.TaggedEnum({ Toggled: {} });
export const AppShellFocusMode = Html.component({
  name: "AppShellFocusMode",
  model: Schema.Struct({ focused: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ focused: false }),
  update: ($) => $.evolve({ focused: !$.model.focused }),
  view: (h, { focused }) =>
    Card(h, { padding: 0, width: 640 }).children(
      AppShell(h, {
        height: "auto",
        variant: "section",
        contentPadding: 4,
        hiddenRegions: focused ? ["topNav", "sideNav"] : [],
        topNav: TopNav(h, {
          heading: "Workspace",
          endContent: TopNavItem(h, {
            label: "Focus mode",
            onPress: Message.Toggled(),
          }),
        }),
        sideNav: (renderMode) =>
          SideNav(h, {
            renderMode,
            children: SideNavItem(h, { label: "Inbox", href: "#inbox" }),
          }),
        children: Button(h, {
          label: focused ? "Show navigation" : "Hide navigation",
          onPress: Message.Toggled(),
        }),
      }),
    ),
});
