import {
  ChartColumn as ChartSvg,
  MessageCircle as MessageSvg,
  Shield as ShieldSvg,
} from "lucide-static";

import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type { Case, CaseState, Node } from "#parity/cases.ts";
import { ringRoom, vstack, W } from "#parity/shared/cases.ts";

const Chart = svg(ChartSvg);
const Message = svg(MessageSvg);
const Shield = svg(ShieldSvg);

/** One row: a Lucide icon, which each host draws as its `Icon`. */
interface TopNavMenuItemCase {
  readonly title: string;
  readonly description?: string | undefined;
  readonly icon?: Glyph | undefined;
  readonly href?: string | undefined;
}

interface TopNavMenuProps {
  readonly label: string;
  readonly items: readonly TopNavMenuItemCase[];
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly TopNavMenu: {
      readonly props: TopNavMenuProps;
      readonly children: readonly [];
    };
  }
}

const ITEMS = [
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
  { title: "Security", icon: Shield },
] as const satisfies readonly TopNavMenuItemCase[];

const LABEL = "Products";

const topNavMenu = (items: readonly TopNavMenuItemCase[] = ITEMS): Node => ({
  component: "TopNavMenu",
  props: { label: LABEL, items },
  children: [],
});

/** Room below for the menu, off the page's edges. */
const menuRoom = (node: Node): Node =>
  vstack({ padding: 2, hAlign: "start", minHeight: 320 }, node);

const OPEN = {
  pseudo: "focus-visible",
  target: LABEL,
  opensPopover: true,
  key: "Enter",
} as const satisfies CaseState;

export const cases: readonly Case[] = [
  { id: "top-nav-menu", width: W, node: ringRoom(topNavMenu()) },
  {
    id: "top-nav-menu-hover",
    width: W,
    node: ringRoom(topNavMenu()),
    state: { pseudo: "hover", target: LABEL },
  },
  {
    id: "top-nav-menu-focus-visible",
    width: W,
    node: ringRoom(topNavMenu()),
    state: { pseudo: "focus-visible", target: LABEL },
  },
  {
    id: "top-nav-menu-open",
    width: 400,
    node: menuRoom(topNavMenu()),
    state: OPEN,
  },
  {
    id: "top-nav-menu-open-plain",
    width: 400,
    node: menuRoom(
      topNavMenu([{ title: "Docs", href: "#docs" }, { title: "Changelog" }]),
    ),
    state: OPEN,
  },
  {
    // The pointer rests on the trigger, which opens the menu after `delay`.
    id: "top-nav-menu-hover-open",
    width: 400,
    node: menuRoom(topNavMenu()),
    state: { pointer: { x: 40, y: 22 }, opensPopover: true },
  },
  {
    // The trigger low in the viewport: the menu fits below but ends within
    // Astryx's 16px gutter from the viewport's bottom, so Astryx flips it
    // above.
    id: "top-nav-menu-open-flip",
    width: 400,
    node: vstack(
      { padding: 2, hAlign: "start" },
      vstack({ height: 514 }),
      topNavMenu(),
    ),
    state: OPEN,
  },
];
