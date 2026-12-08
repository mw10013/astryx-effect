import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavRenderContext,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { createElement } from "react";

import type { Glyph } from "#astryx-effect/glyph.ts";
import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

const icon = (glyph: Glyph | undefined) =>
  glyph === undefined ? undefined : glyphComponent(glyph);

export const renderers: Renderers = {
  SideNav: (node, render) => {
    const {
      header,
      footerIcons,
      isCollapsed,
      hasButton,
      width,
      renderMode,
      ...props
    } = node.props;
    const nav = createElement(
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
    // Astryx's shell hands the piece in context; its `drawer` is the whole
    // drawer, not the port's `drawer-header`, so only these two match.
    return renderMode === "topbar" || renderMode === "drawer-content"
      ? createElement(SideNavRenderContext.Provider, { value: renderMode }, nav)
      : nav;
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
    // Astryx's heading reads the collapsed state from its SideNav.
    const {
      icon: headingIcon,
      menu,
      isNavCollapsed: _rail,
      ...props
    } = node.props;
    return createElement(loose(SideNavHeading), {
      ...props,
      icon: headingIcon === undefined ? undefined : render(headingIcon),
      menu: menu === undefined ? undefined : render(menu),
    });
  },
};
