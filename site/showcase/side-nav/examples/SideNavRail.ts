import { Card } from "astryx-effect/Card.ts";
import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { NavIcon } from "astryx-effect/NavIcon.ts";
import { SideNav } from "astryx-effect/SideNav.ts";
import { SideNavHeading } from "astryx-effect/SideNavHeading.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import { SideNavSection } from "astryx-effect/SideNavSection.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Folder as FolderSvg,
  Inbox as InboxSvg,
  Settings as SettingsSvg,
  Sparkles as SparklesSvg,
  Star as StarSvg,
} from "lucide-static";

const Folder = svg(FolderSvg);
const Inbox = svg(InboxSvg);
const Settings = svg(SettingsSvg);
const Sparkles = svg(SparklesSvg);
const Star = svg(StarSvg);

const PAGES = [
  { label: "Inbox", icon: Inbox },
  { label: "Starred", icon: Star },
] as const;

const PROJECTS = ["Roadmap", "Launch"] as const;

const SideNavRailMessage = UiSchema.TaggedEnum({
  ChangedCollapsed: { isCollapsed: Schema.Boolean },
  ChangedWidth: { width: Schema.Number },
  PressedPage: { page: Schema.String },
});

export const SideNavRail = Html.component({
  name: "SideNavRail",
  model: Schema.Struct({
    isCollapsed: Schema.Boolean,
    width: Schema.Number,
    page: Schema.String,
  }),
  message: SideNavRailMessage,
}).make({
  init: () => ({ isCollapsed: false, width: 240, page: "Inbox" }),
  update: ($, message) =>
    SideNavRailMessage.match(message, {
      ChangedCollapsed: ({ isCollapsed }) =>
        $.evolve({ isCollapsed: () => isCollapsed }),
      ChangedWidth: ({ width }) => $.evolve({ width: () => width }),
      PressedPage: ({ page }) => $.evolve({ page: () => page }),
    }),
  view: (h, model) =>
    Card(h, { padding: 0, width: 560, height: 360 }).children(
      HStack(h, { height: "100%" }).children(
        SideNav(h, {
          collapsible: {
            isCollapsed: model.isCollapsed,
            onCollapsedChange: (isCollapsed) =>
              SideNavRailMessage.ChangedCollapsed({ isCollapsed }),
          },
          resizable: {
            width: model.width,
            minWidth: 200,
            maxWidth: 360,
            onWidthChange: (width) =>
              SideNavRailMessage.ChangedWidth({ width }),
          },
          header: SideNavHeading(h, {
            heading: "Acme",
            headingHref: "#home",
            icon: NavIcon(h, { icon: Icon(h, { icon: Sparkles, size: "sm" }) }),
            isNavCollapsed: model.isCollapsed,
          }).on("click", SideNavRailMessage.PressedPage({ page: "Inbox" }), {
            preventDefault: true,
          }),
          footerIcons: IconButton(h, {
            label: "Settings",
            icon: Icon(h, { icon: Settings }),
            size: "sm",
            variant: "ghost",
          }),
          children: SideNavSection(h, {
            title: "Mail",
            children: [
              ...PAGES.map(({ label, icon }) =>
                SideNavItem(h, {
                  label,
                  icon,
                  href: `#${label}`,
                  isSelected: label === model.page,
                  isNavCollapsed: model.isCollapsed,
                }).on(
                  "click",
                  SideNavRailMessage.PressedPage({ page: label }),
                  { preventDefault: true },
                ),
              ),
              SideNavItem(h, {
                label: "Projects",
                icon: Folder,
                isNavCollapsed: model.isCollapsed,
                children: PROJECTS.map((project) =>
                  SideNavItem(h, {
                    label: project,
                    href: `#${project}`,
                    isSelected: project === model.page,
                  }).on(
                    "click",
                    SideNavRailMessage.PressedPage({ page: project }),
                    { preventDefault: true },
                  ),
                ),
              }),
            ],
          }),
        }),
        HStack(h, {
          padding: 4,
          hAlign: "center",
          vAlign: "center",
          xstyle: undefined,
        }).children(Text(h, { color: "secondary" }).children(model.page)),
      ),
    ),
});
