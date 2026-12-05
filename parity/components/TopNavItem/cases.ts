import { Compass as CompassSvg, Folder as FolderSvg } from "lucide-static";

import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type { TopNavItemProps as PortTopNavItemProps } from "#astryx-effect/TopNavItem.ts";
import type { Case, Node } from "#parity/cases.ts";
import { hstack, ringRoom, STATES, W } from "#parity/shared/cases.ts";

const Compass = svg(CompassSvg);
const Folder = svg(FolderSvg);

// A Lucide icon, which each host draws as its Icon at `sm`.
type TopNavItemProps = Omit<PortTopNavItemProps<never>, "xstyle" | "icon"> & {
  readonly icon?: Glyph | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly TopNavItem: {
      readonly props: TopNavItemProps;
      readonly children: readonly [];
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
