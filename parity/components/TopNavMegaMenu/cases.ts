import {
  ChartColumn as ChartSvg,
  MessageCircle as MessageSvg,
  Shield as ShieldSvg,
} from "lucide-static";

import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type { Case, Node } from "#parity/cases.ts";
import { LONG, vstack, W } from "#parity/shared/cases.ts";

const Chart = svg(ChartSvg);
const Message = svg(MessageSvg);
const Shield = svg(ShieldSvg);

interface MegaMenuItemCase {
  readonly title: string;
  readonly href: string;
  readonly description?: string | undefined;
  readonly icon?: Glyph | undefined;
}

interface FeaturedCase {
  readonly title: string;
  readonly description?: string | undefined;
  readonly image?: string | undefined;
  readonly imageAlt?: string | undefined;
  readonly linkLabel?: string | undefined;
  readonly linkHref?: string | undefined;
}

interface TopNavMegaMenuProps {
  readonly place: "start" | "center" | "drawer";
  readonly label: string;
  readonly items: readonly MegaMenuItemCase[];
  readonly featured?: FeaturedCase | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly TopNavMegaMenu: {
      readonly props: TopNavMegaMenuProps;
      readonly children: readonly [];
    };
  }
}

const LABEL = "Products";

const ITEMS: readonly MegaMenuItemCase[] = [
  {
    title: "Analytics",
    description: "Track and analyze user behavior",
    icon: Chart,
    href: "#analytics",
  },
  {
    title: "Messaging",
    description: "Real-time communication tools",
    icon: Message,
    href: "#messaging",
  },
  { title: "Security", icon: Shield, href: "#security" },
  { title: "Changelog", href: "#changelog" },
];

const FEATURED: FeaturedCase = {
  title: "What's new in v4.0",
  description: "Collaboration in real time.",
  image:
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Crect width='400' height='300' fill='%23808080'/%3E%3C/svg%3E",
  linkLabel: "Read the announcement",
  linkHref: "#v4",
};

const megaMenu = (props: Partial<TopNavMegaMenuProps> = {}): Node => ({
  component: "TopNavMegaMenu",
  props: { place: "start", label: LABEL, items: ITEMS, ...props },
  children: [],
});

const panelRoom = (node: Node, minHeight = 420): Node =>
  vstack({ minHeight }, node);

export const cases: readonly Case[] = [
  { id: "top-nav-mega-menu", width: W, node: megaMenu() },
  {
    id: "top-nav-mega-menu-hover",
    width: W,
    node: megaMenu(),
    state: { pseudo: "hover", target: LABEL },
  },
  {
    id: "top-nav-mega-menu-focus-visible",
    width: W,
    node: megaMenu(),
    state: { pseudo: "focus-visible", target: LABEL },
  },
  {
    id: "top-nav-mega-menu-hover-open",
    width: 960,
    node: panelRoom(megaMenu({ featured: FEATURED })),
    state: { pointer: { x: 60, y: 24 }, opensPopover: true },
    expectedDiff: {
      reason:
        "Linux Chromium rasterizes a few glyph edges differently in the popup",
      linuxMaxPixels: 36,
    },
  },
  {
    // Descriptions long enough for the panel's widest, a whole 960px, since
    // the two sides round a centered fraction of a pixel differently.
    id: "top-nav-mega-menu-center",
    width: 1100,
    node: panelRoom(
      megaMenu({
        place: "center",
        items: ITEMS.map((item) => ({ ...item, description: LONG })),
      }),
      300,
    ),
    state: { pointer: { x: 550, y: 24 }, opensPopover: true },
    expectedDiff: {
      reason:
        "Linux Chromium rounds the centered popup text at a fractional pixel",
      linuxMaxPixels: 469,
    },
  },
  {
    id: "top-nav-mega-menu-item-focus-visible",
    width: 960,
    node: panelRoom(megaMenu(), 260),
    state: {
      pseudo: "focus-visible",
      target: LABEL,
      opensPopover: true,
      key: "Enter",
      focusInside: "Changelog",
    },
  },
  {
    id: "top-nav-mega-menu-narrow",
    width: 480,
    viewport: 560,
    node: panelRoom(megaMenu({ featured: FEATURED }), 560),
    state: { pointer: { x: 60, y: 24 }, opensPopover: true },
  },
  {
    id: "top-nav-mega-menu-drawer",
    width: W,
    node: vstack(
      { padding: 2 },
      megaMenu({ place: "drawer", featured: FEATURED }),
    ),
  },
  {
    id: "top-nav-mega-menu-drawer-open",
    width: W,
    node: vstack(
      { padding: 2 },
      megaMenu({ place: "drawer", featured: FEATURED }),
    ),
    state: { pseudo: "focus-visible", target: LABEL, key: "Enter" },
  },
];
