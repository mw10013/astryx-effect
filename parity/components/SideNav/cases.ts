import {
  Folder as FolderSvg,
  Inbox as InboxSvg,
  Settings as SettingsSvg,
  Sparkles as SparklesSvg,
  Star as StarSvg,
} from "lucide-static";

import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type { SideNavRenderMode } from "#astryx-effect/SideNav.ts";
import type { SideNavHeadingProps as PortSideNavHeadingProps } from "#astryx-effect/SideNavHeading.ts";
import type { SideNavItemProps as PortSideNavItemProps } from "#astryx-effect/SideNavItem.ts";
import type { SideNavSectionProps as PortSideNavSectionProps } from "#astryx-effect/SideNavSection.ts";
import type { Case, Child, Node, NodeOf } from "#parity/cases.ts";
import { ringRoom, STATES, text, vstack, W } from "#parity/shared/cases.ts";

const Folder = svg(FolderSvg);
const Inbox = svg(InboxSvg);
const Settings = svg(SettingsSvg);
const Sparkles = svg(SparklesSvg);
const Star = svg(StarSvg);

// Lucide icons, which both hosts draw; the end content as text, the actions
// as a node; `collapsible` as the open state alone, which each host passes
// its own way.
type SideNavItemProps = Omit<
  PortSideNavItemProps<never>,
  "xstyle" | "endContent" | "actions" | "children" | "collapsible"
> & {
  readonly endContent?: string | undefined;
  readonly actions?: Node | undefined;
  readonly isOpen?: boolean | undefined;
};

type SideNavSectionProps = Omit<
  PortSideNavSectionProps<never>,
  "xstyle" | "children" | "endContent"
> & {
  readonly endContent?: string | undefined;
};

// The menu as its node, whose props both hosts read.
type SideNavHeadingProps = Omit<
  PortSideNavHeadingProps<never>,
  "xstyle" | "icon" | "headerEndContent" | "menu"
> & {
  readonly icon?: Node | undefined;
  readonly headerEndContent?: string | undefined;
  readonly menu?: NodeOf<"NavHeadingMenu"> | undefined;
};

// The header as text or a node; `collapsible` and `resizable` as their
// state alone, which each host passes its own way. `renderMode` is the piece
// an `AppShell` draws, which Astryx's shell hands its side nav in context.
interface SideNavProps {
  readonly renderMode?: SideNavRenderMode | undefined;
  readonly header?: string | Node | undefined;
  readonly footer?: string | undefined;
  readonly footerIcons?: Node | undefined;
  readonly isCollapsed?: boolean | undefined;
  readonly hasButton?: boolean | undefined;
  readonly width?: number | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly SideNav: {
      readonly props: SideNavProps;
      readonly children: readonly Child[];
    };
    readonly SideNavItem: {
      readonly props: SideNavItemProps;
      readonly children: readonly Child[];
    };
    readonly SideNavSection: {
      readonly props: SideNavSectionProps;
      readonly children: readonly Child[];
    };
    readonly SideNavHeading: {
      readonly props: SideNavHeadingProps;
      readonly children: readonly [];
    };
  }
}

const item = (
  props: Partial<SideNavItemProps> = {},
  ...children: Child[]
): Node => ({
  component: "SideNavItem",
  props: { label: "Inbox", href: "#inbox", ...props },
  children,
});

const section = (props: SideNavSectionProps, ...children: Child[]): Node => ({
  component: "SideNavSection",
  props,
  children,
});

const heading = (props: Partial<SideNavHeadingProps> = {}): Node => ({
  component: "SideNavHeading",
  props: { heading: "Acme", ...props },
  children: [],
});

const navIcon: Node = {
  component: "NavIcon",
  props: { icon: Sparkles },
  children: [],
};

const moreButton: Node = {
  component: "IconButton",
  props: { label: "Options", icon: "⋯", variant: "ghost", size: "sm" },
  children: [],
};

const nested = () => [
  item({ label: "Roadmap", href: "#roadmap", isSelected: true }),
  item({ label: "Launch", href: "#launch" }),
];

// A collapsed nav's heading and top-level rows, in its sections too, take
// the state.
const onRail = (child: Child): Child =>
  typeof child === "string"
    ? child
    : child.component === "SideNavItem"
      ? { ...child, props: { ...child.props, isNavCollapsed: true } }
      : child.component === "SideNavHeading"
        ? { ...child, props: { ...child.props, isNavCollapsed: true } }
        : child.component === "SideNavSection"
          ? { ...child, children: child.children.map(onRail) }
          : child;

const sideNav = (props: SideNavProps, ...children: Child[]): Node =>
  props.isCollapsed === true
    ? {
        component: "SideNav",
        props: {
          ...props,
          header: props.header === undefined ? undefined : onRail(props.header),
        },
        children: children.map(onRail),
      }
    : { component: "SideNav", props, children };

const icons: Readonly<Record<string, Glyph>> = {
  Inbox,
  Starred: Star,
  Projects: Folder,
  Settings,
};

const rows = () =>
  Object.entries(icons).map(([label, icon], index) =>
    item({ label, href: `#${label}`, icon, isSelected: index === 0 }),
  );

const railNav = (props: SideNavProps) =>
  sideNav(
    { header: heading({ headingHref: "#home", icon: navIcon }), ...props },
    section({ title: "Menu" }, ...rows().slice(0, 2)),
    section({ title: "Library", endContent: "4" }, ...rows().slice(2)),
    item({ label: "No icon", href: "#none" }),
    item(
      { label: "Projects", icon: Folder, isOpen: true, actions: moreButton },
      ...nested(),
    ),
  );

export const cases: readonly Case[] = [
  {
    id: "side-nav-heading-links",
    width: 440,
    node: {
      component: "SideNavHeading",
      props: {
        heading: "Analytics",
        headingHref: "#analytics",
        superheading: "Acme Suite",
        superheadingHref: "#suite",
        subheading: "Weekly reports",
        subheadingHref: "#reports",
        icon: navIcon,
      },
      children: [],
    },
  },
  {
    id: "side-nav-heading-links-and-menu",
    width: 440,
    node: {
      component: "SideNavHeading",
      props: {
        heading: "Analytics",
        headingHref: "#analytics",
        superheading: "Acme Suite",
        superheadingHref: "#suite",
        subheading: "Weekly reports",
        subheadingHref: "#reports",
        icon: navIcon,
        menu: {
          component: "NavHeadingMenu",
          props: { items: [{ label: "Dashboard", href: "#dashboard" }] },
          children: [],
        },
      },
      children: [],
    },
  },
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
  ...(["topbar", "drawer-content"] as const).map((renderMode) => ({
    id: `side-nav-render-${renderMode}`,
    width: 300,
    node: sideNav(
      {
        renderMode,
        header: heading({ headingHref: "#home", icon: navIcon }),
        footer: "v1.0",
        footerIcons: moreButton,
      },
      ...rows(),
    ),
  })),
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
  {
    id: "side-nav-item-children",
    width: W,
    node: item(
      { label: "Projects", icon: Folder, href: undefined },
      ...nested(),
    ),
  },
  ...[true, false].flatMap((isOpen) => [
    {
      id: `side-nav-item-collapsible-${isOpen ? "open" : "closed"}`,
      width: W,
      node: item(
        { label: "Projects", icon: Folder, href: undefined, isOpen },
        ...nested(),
      ),
    },
    {
      id: `side-nav-item-collapsible-link-${isOpen ? "open" : "closed"}`,
      width: W,
      node: item({ label: "Projects", icon: Folder, isOpen }, ...nested()),
    },
  ]),
  {
    id: "side-nav-item-collapsible-disabled",
    width: W,
    node: item(
      {
        label: "Projects",
        icon: Folder,
        href: undefined,
        isOpen: true,
        isDisabled: true,
      },
      ...nested(),
    ),
  },
  {
    id: "side-nav-item-collapsible-link-disabled",
    width: W,
    node: item(
      { label: "Projects", icon: Folder, isOpen: true, isDisabled: true },
      ...nested(),
    ),
  },
  {
    id: "side-nav-item-nested-twice",
    width: W,
    node: item(
      { label: "Projects", href: undefined },
      item({ label: "Q3", href: undefined }, ...nested()),
    ),
  },
  {
    id: "side-nav-item-nested-sm",
    width: W,
    node: item(
      { label: "Projects", href: undefined, size: "sm" },
      item({ label: "Roadmap", href: "#roadmap", size: "sm" }),
    ),
  },
  {
    id: "side-nav-item-actions",
    width: W,
    node: item({ icon: Inbox, endContent: "12", actions: moreButton }),
  },
  {
    id: "side-nav-item-actions-selected",
    width: W,
    node: item({ icon: Inbox, isSelected: true, actions: moreButton }),
  },
  {
    id: "side-nav-item-actions-collapsible",
    width: W,
    node: item(
      { label: "Projects", icon: Folder, isOpen: true, actions: moreButton },
      ...nested(),
    ),
  },
  {
    id: "side-nav-section",
    width: 300,
    node: section({ title: "Workspace" }, ...rows()),
  },
  {
    id: "side-nav-section-subtitle",
    width: 300,
    node: section(
      { title: "Workspace", subtitle: "Acme Corp", endContent: "4" },
      ...rows(),
    ),
  },
  {
    id: "side-nav-section-header-hidden",
    width: 300,
    node: section({ title: "Workspace", isHeaderHidden: true }, ...rows()),
  },
  { id: "side-nav-heading", width: 300, node: heading() },
  {
    id: "side-nav-heading-lines",
    width: 300,
    node: heading({
      superheading: "Workspace",
      subheading: "Free plan",
      icon: navIcon,
    }),
  },
  {
    id: "side-nav-heading-link",
    width: 300,
    node: heading({ headingHref: "#home", icon: navIcon }),
  },
  {
    id: "side-nav-heading-link-end",
    width: 300,
    node: heading({ headingHref: "#home", headerEndContent: "Beta" }),
  },
  {
    id: "side-nav-heading-end",
    width: 300,
    node: heading({ headerEndContent: "Beta" }),
  },
  {
    id: "side-nav-sections",
    width: 300,
    node: sideNav(
      {},
      section({ title: "Menu", isHeaderHidden: true }, ...rows().slice(0, 2)),
      section({ title: "Library" }, ...rows().slice(2)),
    ),
  },
  ...[false, true].map((isCollapsed) => ({
    id: `side-nav-collapsible${isCollapsed ? "-collapsed" : ""}`,
    width: 300,
    node: railNav({ isCollapsed }),
  })),
  {
    id: "side-nav-collapsed-footer-icons",
    width: 300,
    node: railNav({ isCollapsed: true, footerIcons: moreButton }),
  },
  {
    id: "side-nav-collapsed-no-button",
    width: 300,
    node: railNav({ isCollapsed: true, hasButton: false }),
  },
  {
    id: "side-nav-collapsed-heading",
    width: 300,
    node: sideNav(
      { isCollapsed: true, header: heading({ icon: navIcon }) },
      item({ icon: Inbox }),
    ),
  },
  {
    id: "side-nav-collapsed-heading-end",
    width: 300,
    node: sideNav(
      {
        isCollapsed: true,
        header: heading({
          headingHref: "#home",
          icon: navIcon,
          headerEndContent: "Beta",
        }),
      },
      // One label and href twice, told apart by their keys.
      item({ key: "sm", icon: Inbox, size: "sm" }),
      item({ key: "lg", icon: Star, size: "lg" }),
    ),
  },
  {
    id: "side-nav-resizable",
    width: 400,
    node: sideNav({ width: 320 }, ...rows()),
  },
  {
    id: "side-nav-resize-handle-hover",
    width: 400,
    node: sideNav({ width: 320 }, ...rows()),
    state: { pointer: { x: 312, y: 64 } },
  },
  {
    id: "side-nav-resizable-collapsed",
    width: 400,
    node: sideNav({ width: 320, isCollapsed: true }, ...rows()),
  },
  ...(["focus-visible", "hover"] as const).flatMap((pseudo) => [
    {
      id: `side-nav-collapse-button-${pseudo}`,
      width: 300,
      node: sideNav({ isCollapsed: false }, ...rows()),
      state: { pseudo, target: "Collapse sidebar" },
    },
    {
      id: `side-nav-rail-item-${pseudo}`,
      width: 300,
      node: sideNav({ isCollapsed: true }, ...rows()),
      state: {
        pseudo,
        target: "Starred",
        opensPopover: pseudo === "focus-visible",
      },
    },
  ]),
  // The rail heading's link shows the heading in a tooltip on keyboard focus
  // and on a resting pointer.
  ...[
    {
      id: "side-nav-rail-heading-focus-visible",
      state: { pseudo: "focus-visible", target: "Acme", opensPopover: true },
    },
    {
      id: "side-nav-rail-heading-hover",
      state: { pointer: { x: 24, y: 22 }, opensPopover: true },
    },
  ].map(({ id, state }) => ({
    id,
    width: 300,
    node: sideNav(
      {
        isCollapsed: true,
        header: heading({ headingHref: "#home", icon: navIcon }),
      },
      ...rows().slice(0, 2),
    ),
    state,
  })),
  // The rail heading's menu button shows the heading on keyboard focus.
  {
    id: "side-nav-rail-heading-menu-focus-visible",
    width: 300,
    node: sideNav(
      {
        isCollapsed: true,
        header: heading({
          icon: navIcon,
          menu: {
            component: "NavHeadingMenu",
            props: { items: [{ label: "Globex", href: "#globex" }] },
            children: [],
          },
        }),
      },
      ...rows().slice(0, 2),
    ),
    state: { pseudo: "focus-visible", target: "Acme", opensPopover: true },
  },
  // A rail row with children: keyboard focus shows its label, and Enter
  // opens its flyout of the children, drawn expanded. Disabled, it still opens.
  ...[
    { id: "side-nav-rail-group-focus-visible", key: undefined },
    { id: "side-nav-rail-flyout", key: "Enter" },
    { id: "side-nav-rail-flyout-disabled", key: "Enter", isDisabled: true },
  ].map(({ id, key, isDisabled }) => ({
    id,
    width: 300,
    node: sideNav(
      { isCollapsed: true },
      ...rows().slice(0, 2),
      item(
        { label: "Projects", icon: Folder, href: undefined, isDisabled },
        ...nested(),
      ),
    ),
    state: {
      pseudo: "focus-visible" as const,
      target: "Projects",
      opensPopover: true,
      key,
    },
  })),
  ...(["focus-visible", "hover"] as const).flatMap((pseudo) => [
    {
      id: `side-nav-item-actions-${pseudo}`,
      width: W,
      node: ringRoom(item({ icon: Inbox, actions: moreButton })),
      state: { pseudo, target: "Inbox" },
    },
    {
      id: `side-nav-item-toggle-${pseudo}`,
      width: W,
      node: ringRoom(item({ label: "Projects", isOpen: true }, ...nested())),
      state: { pseudo, target: "Collapse Projects" },
    },
    {
      id: `side-nav-heading-link-${pseudo}`,
      width: 300,
      node: ringRoom(heading({ headingHref: "#home" })),
      state: { pseudo, target: "Acme" },
    },
  ]),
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
  {
    // The rail low in the viewport: the flyout fits at the row's start but
    // ends within Astryx's 16px gutter from the viewport's bottom, so Astryx
    // lines it up with the row's end.
    id: "side-nav-rail-flyout-flip",
    width: 300,
    node: vstack(
      { hAlign: "start" },
      vstack({ height: 602 }),
      sideNav(
        { isCollapsed: true },
        ...rows().slice(0, 2),
        item({ label: "Projects", icon: Folder, href: undefined }, ...nested()),
      ),
    ),
    state: {
      pseudo: "focus-visible",
      target: "Projects",
      opensPopover: true,
      key: "Enter",
    },
  },
];
