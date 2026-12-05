import { Folder, type IconNode, Inbox, Settings, Star } from "lucide";

import type { SideNavItemProps as PortSideNavItemProps } from "#astryx-effect/SideNavItem.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { ringRoom, STATES, text, W } from "#parity/shared/cases.ts";

// Lucide icons, which both hosts draw; the end content as text.
type SideNavItemProps = Omit<
  PortSideNavItemProps<never>,
  "xstyle" | "endContent"
> & {
  readonly endContent?: string | undefined;
};

interface SideNavProps {
  readonly header?: string | undefined;
  readonly footer?: string | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly SideNav: {
      readonly props: SideNavProps;
      readonly children: readonly Child[];
    };
    readonly SideNavItem: {
      readonly props: SideNavItemProps;
      readonly children: readonly [];
    };
  }
}

const item = (props: Partial<SideNavItemProps> = {}): Node => ({
  component: "SideNavItem",
  props: { label: "Inbox", href: "#inbox", ...props },
  children: [],
});

const sideNav = (props: SideNavProps, ...children: Child[]): Node => ({
  component: "SideNav",
  props,
  children,
});

const icons: Readonly<Record<string, IconNode>> = {
  Inbox,
  Starred: Star,
  Projects: Folder,
  Settings,
};

const rows = () =>
  Object.entries(icons).map(([label, icon], index) =>
    item({ label, href: `#${label}`, icon, isSelected: index === 0 }),
  );

export const cases: readonly Case[] = [
  { id: "side-nav-item", width: W, node: item() },
  { id: "side-nav-item-selected", width: W, node: item({ isSelected: true }) },
  { id: "side-nav-item-disabled", width: W, node: item({ isDisabled: true }) },
  {
    id: "side-nav-item-button",
    width: W,
    node: item({ href: undefined }),
  },
  { id: "side-nav-item-icon", width: W, node: item({ icon: Inbox }) },
  {
    id: "side-nav-item-selected-icon",
    width: W,
    node: item({ icon: Star, selectedIcon: Inbox, isSelected: true }),
  },
  {
    id: "side-nav-item-disabled-icon",
    width: W,
    node: item({ icon: Inbox, isDisabled: true }),
  },
  {
    id: "side-nav-item-end-content",
    width: W,
    node: item({ icon: Inbox, endContent: "12" }),
  },
  {
    id: "side-nav-item-long",
    width: 160,
    node: item({ label: "A label far too long for its row", icon: Inbox }),
  },
  ...(["sm", "lg"] as const).map((size) => ({
    id: `side-nav-item-${size}`,
    width: W,
    node: item({ icon: Inbox, size }),
  })),
  { id: "side-nav", width: 300, node: sideNav({}, ...rows()) },
  {
    id: "side-nav-header-footer",
    width: 300,
    node: sideNav({ header: "Workspace", footer: "v1.0" }, ...rows()),
  },
  {
    id: "side-nav-text",
    width: 300,
    node: sideNav({}, text("Recent"), item()),
  },
  ...STATES.flatMap((pseudo) => [
    {
      id: `side-nav-item-${pseudo}`,
      width: W,
      node: ringRoom(item()),
      state: { pseudo, target: "Inbox" },
    },
    {
      id: `side-nav-item-selected-${pseudo}`,
      width: W,
      node: ringRoom(item({ isSelected: true })),
      state: { pseudo, target: "Inbox" },
    },
  ]),
];
