import { SideNav } from "#astryx-effect/SideNav.ts";
import { SideNavItem } from "#astryx-effect/SideNavItem.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  SideNav: (h, node, render) =>
    SideNav(h, { ...node.props, children: node.children.map(render) }),
  SideNavItem: (h, node) => SideNavItem(h, node.props),
};
