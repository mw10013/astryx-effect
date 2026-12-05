import { SideNav, SideNavItem } from "@astryxdesign/core/SideNav";
import type { IconNode } from "lucide";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, lucide } from "#parity/shared/astryx.ts";

const icon = (glyph: IconNode | undefined) =>
  glyph === undefined ? undefined : lucide(glyph);

export const renderers: Renderers = {
  SideNav: (node, render) =>
    createElement(
      loose(SideNav),
      { ...node.props },
      ...node.children.map(render),
    ),
  SideNavItem: (node) =>
    createElement(loose(SideNavItem), {
      ...node.props,
      icon: icon(node.props.icon),
      selectedIcon: icon(node.props.selectedIcon),
    }),
};
