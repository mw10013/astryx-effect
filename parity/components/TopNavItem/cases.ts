import { Compass as CompassSvg, Folder as FolderSvg } from "lucide-static";

import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type { TopNavItemProps as PortTopNavItemProps } from "#astryx-effect/TopNavItem.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import {
  hstack,
  ringRoom,
  STATES,
  text,
  vstack,
  W,
} from "#parity/shared/cases.ts";

const Compass = svg(CompassSvg);
const Folder = svg(FolderSvg);

// A Lucide icon, which each host draws as its Icon at `sm`; the node's
// children draw in the label's place.
type TopNavItemProps = Omit<
  PortTopNavItemProps<never>,
  "xstyle" | "icon" | "children"
> & {
  readonly icon?: Glyph | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly TopNavItem: {
      readonly props: TopNavItemProps;
      readonly children: readonly Child[];
    };
  }
}

const navItem = (props: Partial<TopNavItemProps> = {}): Node => ({
  component: "TopNavItem",
  props: { label: "Stash", href: "#stash", ...props },
  children: [],
});

export const cases: readonly Case[] = [
  {
    id: "top-nav-item",
    width: W,
    node: navItem(),
  },
  {
    id: "top-nav-item-selected",
    width: W,
    node: navItem({ isSelected: true }),
  },
  {
    id: "top-nav-item-disabled",
    width: W,
    node: navItem({ isDisabled: true }),
  },
  {
    id: "top-nav-item-icon",
    width: W,
    node: navItem({ icon: Folder, isSelected: true }),
  },
  {
    id: "top-nav-item-icon-only",
    width: W,
    node: navItem({ icon: Compass, label: "Explore", isIconOnly: true }),
  },
  {
    // Content in the label's place: a long email clamped to one line in a
    // column narrower than it, as saas' top nav draws the account link.
    id: "top-nav-item-children",
    width: W,
    node: vstack(
      { maxWidth: 160 },
      {
        component: "TopNavItem",
        props: { label: "Account", href: "#account" },
        children: [
          text("ada.lovelace@analytical-engine.example", { maxLines: 1 }),
        ],
      },
    ),
  },
  {
    // A row of items, as a header draws them.
    id: "top-nav-item-row",
    width: W,
    node: hstack(
      { gap: 1, vAlign: "center" },
      navItem({ isSelected: true }),
      navItem({ label: "Downloads", href: "#downloads" }),
      navItem({ label: "Review", href: "#review" }),
    ),
  },
  ...[false, true].map((isSelected) => ({
    // A row of AppShell's phone drawer.
    id: `top-nav-item-drawer${isSelected ? "-selected" : ""}`,
    width: W,
    node: navItem({ renderMode: "drawer-content", isSelected }),
  })),
  ...(["sm", "lg"] as const).map((size) => ({
    // A drawer row's size, which sets its height and padding.
    id: `top-nav-item-drawer-${size}`,
    width: W,
    node: navItem({ renderMode: "drawer-content", size }),
  })),
  ...STATES.flatMap((pseudo) => [
    {
      id: `top-nav-item-${pseudo}`,
      width: W,
      node: ringRoom(navItem()),
      state: { pseudo, target: "Stash" },
    },
    {
      id: `top-nav-item-selected-${pseudo}`,
      width: W,
      node: ringRoom(navItem({ isSelected: true })),
      state: { pseudo, target: "Stash" },
    },
  ]),
];
