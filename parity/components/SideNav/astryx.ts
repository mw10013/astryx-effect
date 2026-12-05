import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import type { IconNode } from "lucide";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, lucide } from "#parity/shared/astryx.ts";

const icon = (glyph: IconNode | undefined) =>
  glyph === undefined ? undefined : lucide(glyph);

export const renderers: Renderers = {
  SideNav: (node, render) => {
    const { header, footerIcons, isCollapsed, hasButton, width, ...props } =
      node.props;
    return createElement(
      loose(SideNav),
      {
        ...props,
        header:
          header === undefined || typeof header === "string"
            ? header
            : render(header),
        footerIcons:
          footerIcons === undefined ? undefined : render(footerIcons),
        collapsible:
          isCollapsed === undefined
            ? undefined
            : {
                isCollapsed,
                onCollapsedChange: () => undefined,
                ...(hasButton === undefined ? {} : { hasButton }),
              },
        resizable: width === undefined ? undefined : { defaultWidth: width },
      },
      ...node.children.map(render),
    );
  },
  SideNavItem: (node, render) => {
    // Astryx's rows read the collapsed state from their SideNav.
    const { actions, isOpen, isNavCollapsed: _rail, ...props } = node.props;
    return createElement(
      loose(SideNavItem),
      {
        ...props,
        icon: icon(props.icon),
        selectedIcon: icon(props.selectedIcon),
        actions: actions === undefined ? undefined : render(actions),
        // Without `collapsible`, the port's nested rows always show, as
        // Astryx's do with `collapsible={false}`.
        collapsible: isOpen === undefined ? false : { isCollapsed: !isOpen },
      },
      ...node.children.map(render),
    );
  },
  SideNavSection: (node, render) =>
    createElement(
      loose(SideNavSection),
      { ...node.props },
      ...node.children.map(render),
    ),
  SideNavHeading: (node, render) => {
    const { icon: headingIcon, ...props } = node.props;
    return createElement(loose(SideNavHeading), {
      ...props,
      icon: headingIcon === undefined ? undefined : render(headingIcon),
    });
  },
};
