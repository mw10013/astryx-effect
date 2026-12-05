import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { SideNav } from "astryx-effect/SideNav.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Building2 as Building2Svg,
  PinOff as PinOffSvg,
  Pin as PinSvg,
  User as UserSvg,
} from "lucide-static";

const Building2 = svg(Building2Svg);
const Pin = svg(PinSvg);
const PinOff = svg(PinOffSvg);
const User = svg(UserSvg);

const WORKSPACES = [
  { name: "Personal", icon: User, chats: ["Trip ideas", "Reading list"] },
  {
    name: "Acme Corp",
    icon: Building2,
    chats: ["Launch plan", "Hiring rubric", "Q3 review"],
  },
] as const;

const Workspace = Schema.Literals(WORKSPACES.map(({ name }) => name));

const SideNavNestedMessage = UiSchema.TaggedEnum({
  ToggledWorkspace: { workspace: Workspace, open: Schema.Boolean },
  PressedChat: { chat: Schema.String },
  ToggledPin: { chat: Schema.String },
});

export const SideNavNested = Html.component({
  name: "SideNavNested",
  model: Schema.Struct({
    open: Schema.Array(Workspace),
    chat: Schema.String,
    pinned: Schema.Array(Schema.String),
  }),
  message: SideNavNestedMessage,
}).make({
  init: () => ({
    open: ["Acme Corp"] as const,
    chat: "Launch plan",
    pinned: [],
  }),
  update: ($, message) =>
    SideNavNestedMessage.match(message, {
      ToggledWorkspace: ({ workspace, open }) =>
        $.evolve({
          open: (all) =>
            open
              ? [...all, workspace]
              : all.filter((each) => each !== workspace),
        }),
      PressedChat: ({ chat }) => $.evolve({ chat: () => chat }),
      ToggledPin: ({ chat }) =>
        $.evolve({
          pinned: (all) =>
            all.includes(chat)
              ? all.filter((each) => each !== chat)
              : [...all, chat],
        }),
    }),
  view: (h, model) =>
    SideNav(h, {
      children: WORKSPACES.map(({ name, icon, chats }) =>
        SideNavItem(h, {
          label: name,
          icon,
          collapsible: {
            key: name,
            props: { open: model.open.includes(name) },
            onEmit: {
              Toggled: ({ open }) =>
                SideNavNestedMessage.ToggledWorkspace({
                  workspace: name,
                  open,
                }),
              Settled: () => undefined,
            },
          },
          children: chats.map((chat) => {
            const isPinned = model.pinned.includes(chat);
            return SideNavItem(h, {
              label: chat,
              href: `#${chat}`,
              isSelected: chat === model.chat,
              actions: IconButton(h, {
                label: isPinned ? `Unpin ${chat}` : `Pin ${chat}`,
                icon: Icon(h, { icon: isPinned ? PinOff : Pin }),
                size: "sm",
                variant: "ghost",
                onPress: SideNavNestedMessage.ToggledPin({ chat }),
              }),
            }).on("click", SideNavNestedMessage.PressedChat({ chat }), {
              preventDefault: true,
            });
          }),
        }),
      ),
    }),
});
