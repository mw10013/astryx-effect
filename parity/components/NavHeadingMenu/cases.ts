import {
  Building2 as BuildingSvg,
  Settings as SettingsSvg,
  Sparkles as SparklesSvg,
} from "lucide-static";

import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type {
  NavHeadingMenuContentData,
  NavHeadingMenuDividerData,
  NavHeadingMenuItemProps as PortNavHeadingMenuItemProps,
  NavHeadingMenuProps as PortNavHeadingMenuProps,
} from "#astryx-effect/NavHeadingMenu.ts";
import type { Case, CaseState, Node, NodeOf } from "#parity/cases.ts";
import { vstack } from "#parity/shared/cases.ts";

const Building = svg(BuildingSvg);
const Settings = svg(SettingsSvg);
const Sparkles = svg(SparklesSvg);

// Lucide icons, which both hosts draw.
type NavHeadingMenuItemProps = Omit<
  PortNavHeadingMenuItemProps,
  "xstyle" | "icon"
> & { readonly icon?: Glyph | undefined };

interface NavHeadingMenuProps extends Omit<
  PortNavHeadingMenuProps,
  "xstyle" | "items"
> {
  readonly items: readonly (
    | NavHeadingMenuItemProps
    | NavHeadingMenuDividerData
    | (Omit<NavHeadingMenuContentData, "content"> & {
        readonly content: string;
      })
  )[];
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    /** Drawn only as a heading's `menu`. */
    readonly NavHeadingMenu: {
      readonly props: NavHeadingMenuProps;
      readonly children: readonly [];
    };
  }
}

/** The organization switcher: the other organizations, then all of them. */
const ORGANIZATIONS = [
  { label: "Globex", description: "Member", href: "#globex" },
  { label: "Initech", description: "Owner", href: "#initech" },
  { type: "divider" },
  { label: "All organizations", href: "#organizations" },
] as const satisfies NavHeadingMenuProps["items"];

const menu = (
  props: Partial<NavHeadingMenuProps> = {},
): NodeOf<"NavHeadingMenu"> => ({
  component: "NavHeadingMenu",
  props: { items: ORGANIZATIONS, ...props },
  children: [],
});

const navIcon: Node = {
  component: "NavIcon",
  props: { icon: Sparkles },
  children: [],
};

interface HeadingLook {
  readonly icon?: Node;
  readonly subheading?: string;
}

/** The organization switcher's heading: an icon and the member's role. */
const SWITCHER = { icon: navIcon, subheading: "Owner" } satisfies HeadingLook;

/** A side nav's heading with the menu, with room below for the panel. */
const heading = (
  menuNode: NodeOf<"NavHeadingMenu">,
  look: HeadingLook = SWITCHER,
): Node =>
  vstack(
    { padding: 4, hAlign: "stretch", minHeight: 320 },
    {
      component: "SideNavHeading",
      props: { heading: "Acme", ...look, menu: menuNode },
      children: [],
    },
  );

const OPEN = {
  pseudo: "focus-visible",
  target: "Acme, Open menu",
  opensPopover: true,
  key: "Enter",
} as const satisfies CaseState;

/** The heading on a collapsed side nav's rail, its icon alone. */
const onRail: Node = {
  component: "SideNav",
  props: {
    isCollapsed: true,
    header: {
      component: "SideNavHeading",
      props: { heading: "Acme", icon: navIcon, menu: menu() },
      children: [],
    },
  },
  children: [],
};

export const cases: readonly Case[] = [
  { id: "nav-heading-menu-closed", width: 280, node: heading(menu()) },
  { id: "nav-heading-menu-rail", width: 300, node: onRail },
  {
    id: "nav-heading-menu-closed-text",
    width: 280,
    node: heading(menu(), {}),
  },
  {
    id: "nav-heading-menu",
    width: 280,
    node: heading(menu()),
    state: OPEN,
  },
  ...(["sm", "lg"] as const).map((size) => ({
    id: `nav-heading-menu-${size}`,
    width: 280,
    node: heading(menu({ size })),
    state: OPEN,
  })),
  {
    id: "nav-heading-menu-min-width",
    width: 400,
    node: heading(menu({ minWidth: 320 })),
    state: OPEN,
  },
  {
    id: "nav-heading-menu-icons",
    width: 280,
    node: heading(
      menu({
        items: [
          { label: "Globex", icon: Building, href: "#globex" },
          { label: "Settings", icon: Settings, href: "#settings" },
          { label: "Billing", href: "#billing", isDisabled: true },
        ],
      }),
    ),
    state: OPEN,
  },
  {
    id: "nav-heading-menu-actions",
    width: 280,
    node: heading(
      menu({
        items: [
          { label: "Globex", href: "#globex" },
          { type: "content", content: "2 invitations wait" },
          { label: "New organization", icon: Building },
          { label: "Leave Acme", isDisabled: true },
        ],
      }),
    ),
    state: OPEN,
  },
  {
    id: "nav-heading-menu-icon-description",
    width: 280,
    node: heading(
      menu({
        items: [
          {
            label: "Globex",
            description: "Member",
            icon: Building,
            href: "#globex",
          },
          {
            label: "Initech",
            description: "Owner",
            icon: Sparkles,
            href: "#initech",
          },
        ],
      }),
    ),
    state: OPEN,
  },
  {
    // The heading low in the viewport: the panel fits below but ends within
    // Astryx's 16px gutter from the viewport's bottom, so Astryx flips it
    // above.
    id: "nav-heading-menu-flip",
    width: 280,
    node: vstack({ padding: 4, hAlign: "stretch" }, vstack({ height: 543 }), {
      component: "SideNavHeading",
      props: { heading: "Acme", ...SWITCHER, menu: menu() },
      children: [],
    }),
    state: OPEN,
  },
];
