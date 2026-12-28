import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { NavIcon } from "astryx-effect/NavIcon.ts";
import { SideNav } from "astryx-effect/SideNav.ts";
import { SideNavHeading } from "astryx-effect/SideNavHeading.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import { SideNavSection } from "astryx-effect/SideNavSection.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Building2 as BuildingSvg,
  Inbox as InboxSvg,
  Users as UsersSvg,
} from "lucide-static";

const Building = svg(BuildingSvg);
const Inbox = svg(InboxSvg);
const Users = svg(UsersSvg);

const ORGANIZATIONS = [
  { name: "Acme", role: "Owner" },
  { name: "Globex", role: "Member" },
  { name: "Initech", role: "Owner" },
];

const SideNavHeadingMenuMessage = UiSchema.TaggedEnum({
  Switched: { organization: Schema.String },
});

export const SideNavHeadingMenu = Html.component({
  name: "SideNavHeadingMenu",
  model: Schema.Struct({ organization: Schema.String }),
  message: SideNavHeadingMenuMessage,
}).make({
  init: () => ({ organization: "Acme" }),
  update: {
    Switched: ($, { organization }) => $.evolve({ organization }),
  },
  view: (h, model) =>
    SideNav(h, {
      header: SideNavHeading(h, {
        heading: model.organization,
        subheading: ORGANIZATIONS.find(
          ({ name }) => name === model.organization,
        )?.role,
        icon: NavIcon(h, { icon: Icon(h, { icon: Building, size: "sm" }) }),
        menu: {
          closeOnClick: true,
          items: [
            ...ORGANIZATIONS.filter(
              ({ name }) => name !== model.organization,
            ).map(({ name, role }) => ({
              label: name,
              description: role,
              onPress: SideNavHeadingMenuMessage.Switched({
                organization: name,
              }),
            })),
            { type: "divider" },
            {
              type: "content",
              content: VStack(h, {
                paddingInline: 2,
                paddingBlock: 1,
              }).children(
                Text(h, { type: "supporting" }).children(
                  "2 invitations waiting",
                ),
              ),
            },
            { label: "All organizations", href: "#organizations" },
          ],
        },
      }),
      children: SideNavSection(h, {
        title: model.organization,
        isHeaderHidden: true,
        children: [
          SideNavItem(h, { label: "Inbox", icon: Inbox, href: "#inbox" }),
          SideNavItem(h, { label: "Members", icon: Users, href: "#members" }),
        ],
      }),
    }),
});
