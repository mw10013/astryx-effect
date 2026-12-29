import { Sparkles as SparklesSvg } from "lucide-static";

import { svg } from "#astryx-effect/glyph.ts";
import type { TopNavProps as PortTopNavProps } from "#astryx-effect/TopNav.ts";
import type { TopNavHeadingProps as PortTopNavHeadingProps } from "#astryx-effect/TopNavHeading.ts";
import type { Case, CaseState, Child, Node, NodeOf } from "#parity/cases.ts";
import { vstack } from "#parity/shared/cases.ts";

const Sparkles = svg(SparklesSvg);

// Each slot as a list of children, which both hosts draw in order.
type TopNavProps = Omit<
  PortTopNavProps<never>,
  | "xstyle"
  | "heading"
  | "startContent"
  | "centerContent"
  | "endContent"
  | "renderMode"
> & {
  /**
   * The port's `renderMode`; on Astryx, the mode `AppShell` hands its
   * `TopNav` through context.
   */
  readonly renderMode?: "default" | "mobile-bar" | undefined;
  readonly heading?: Node | undefined;
  readonly startContent?: readonly Child[] | undefined;
  readonly centerContent?: readonly Child[] | undefined;
  readonly endContent?: readonly Child[] | undefined;
};

// The logo as its node, the end content as text, the menu as its node.
type TopNavHeadingProps = Omit<
  PortTopNavHeadingProps<never>,
  "xstyle" | "logo" | "headerEndContent" | "menu"
> & {
  readonly logo?: Node | undefined;
  readonly headerEndContent?: string | undefined;
  readonly menu?: NodeOf<"NavHeadingMenu"> | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly TopNav: {
      readonly props: TopNavProps;
      readonly children: readonly [];
    };
    readonly TopNavHeading: {
      readonly props: TopNavHeadingProps;
      readonly children: readonly [];
    };
  }
}

const navIcon: Node = {
  component: "NavIcon",
  props: { icon: Sparkles },
  children: [],
};

const heading = (props: Partial<TopNavHeadingProps> = {}): Node => ({
  component: "TopNavHeading",
  props: { heading: "Saas", ...props },
  children: [],
});

const item = (label: string, isSelected = false): Node => ({
  component: "TopNavItem",
  props: { label, href: `#${label}`, isSelected },
  children: [],
});

const button = (label: string): Node => ({
  component: "Button",
  props: { label, variant: "ghost" },
  children: [],
});

const topNav = (props: Partial<TopNavProps> = {}): Node => ({
  component: "TopNav",
  props: {
    heading: heading({ logo: navIcon, headingHref: "#home" }),
    startContent: [item("Organizations", true)],
    endContent: [item("ada@example.com"), button("Sign out")],
    ...props,
  },
  children: [],
});

const MENU: NodeOf<"NavHeadingMenu"> = {
  component: "NavHeadingMenu",
  props: {
    items: [
      { label: "Dashboard", href: "#dashboard" },
      { label: "Analytics", description: "Weekly reports", href: "#analytics" },
      { type: "divider" },
      { label: "All products", href: "#products" },
    ],
  },
  children: [],
};

/** Room below for the menu's panel. */
const withRoom = (node: Node): Node =>
  vstack({ padding: 4, hAlign: "start", minHeight: 300 }, node);

const open = (target: string) =>
  ({
    pseudo: "focus-visible",
    target,
    opensPopover: true,
    key: "Enter",
  }) as const satisfies CaseState;

export const cases: readonly Case[] = [
  {
    id: "top-nav-heading-links",
    width: 440,
    node: {
      component: "TopNavHeading",
      props: {
        heading: "Analytics",
        headingHref: "#analytics",
        superheading: "Acme Suite",
        superheadingHref: "#suite",
        subheading: "Weekly reports",
        subheadingHref: "#reports",
        logo: navIcon,
      },
      children: [],
    },
  },
  {
    id: "top-nav-heading-links-and-menu",
    width: 440,
    node: {
      component: "TopNavHeading",
      props: {
        heading: "Analytics",
        headingHref: "#analytics",
        superheading: "Acme Suite",
        superheadingHref: "#suite",
        subheading: "Weekly reports",
        subheadingHref: "#reports",
        logo: navIcon,
        menu: {
          component: "NavHeadingMenu",
          props: { items: [{ label: "Dashboard", href: "#dashboard" }] },
          children: [],
        },
      },
      children: [],
    },
  },
  { id: "top-nav-heading", width: 320, node: heading() },
  {
    id: "top-nav-heading-lines",
    width: 320,
    node: heading({ superheading: "Suite", subheading: "Team plan" }),
  },
  {
    id: "top-nav-heading-logo-link",
    width: 320,
    node: heading({ logo: navIcon, headingHref: "#home" }),
  },
  {
    id: "top-nav-heading-logo-only",
    width: 320,
    node: heading({ heading: undefined, logo: navIcon }),
  },
  {
    id: "top-nav-heading-logo-only-link",
    width: 320,
    node: heading({
      heading: undefined,
      logo: navIcon,
      headingHref: "#home",
      logoLabel: "Saas home",
    }),
  },
  {
    id: "top-nav-heading-end",
    width: 320,
    node: heading({ logo: navIcon, headerEndContent: "Beta" }),
  },
  {
    id: "top-nav-heading-menu-closed",
    width: 320,
    node: heading({ logo: navIcon, subheading: "Acme", menu: MENU }),
  },
  {
    id: "top-nav-heading-menu",
    width: 320,
    node: withRoom(heading({ logo: navIcon, subheading: "Acme", menu: MENU })),
    state: open("Saas, Open menu"),
  },
  {
    id: "top-nav-heading-menu-text",
    width: 320,
    node: withRoom(heading({ menu: MENU })),
    state: open("Saas, Open menu"),
  },
  { id: "top-nav", width: 720, node: topNav() },
  {
    // A phone's width: the end region wraps to a second line.
    id: "top-nav-narrow",
    width: 360,
    node: topNav(),
  },
  {
    id: "top-nav-center",
    width: 720,
    node: topNav({
      startContent: undefined,
      centerContent: [item("Home", true), item("Docs"), item("Blog")],
      endContent: [button("Sign in")],
    }),
  },
  {
    // The phone bar AppShell draws: the heading and the end content. With
    // no start or center content there is no drawer, so no toggle.
    id: "top-nav-mobile-bar",
    width: 360,
    node: topNav({ startContent: undefined, renderMode: "mobile-bar" }),
  },
  {
    id: "top-nav-heading-only",
    width: 720,
    node: topNav({ startContent: undefined, endContent: undefined }),
  },
];
