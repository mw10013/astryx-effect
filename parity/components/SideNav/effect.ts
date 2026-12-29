import { SideNav } from "#astryx-effect/SideNav.ts";
import { SideNavHeading } from "#astryx-effect/SideNavHeading.ts";
import { SideNavItem } from "#astryx-effect/SideNavItem.ts";
import { SideNavSection } from "#astryx-effect/SideNavSection.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  SideNav: (h, node, render) => {
    const { header, footerIcons, isCollapsed, hasButton, width, ...props } =
      node.props;
    // Parity draws a still frame, so the controls' messages are never sent.
    const never = () => undefined as never;
    return SideNav(h, {
      ...props,
      header:
        header === undefined || typeof header === "string"
          ? header
          : render(header),
      footerIcons: footerIcons === undefined ? undefined : render(footerIcons),
      collapsible:
        isCollapsed === undefined
          ? undefined
          : { isCollapsed, hasButton, onCollapsedChange: never },
      resizable:
        width === undefined ? undefined : { width, onWidthChange: never },
      children: node.children.map(render),
    });
  },
  SideNavItem: (h, node, render) => {
    const { actions, isOpen, ...props } = node.props;
    const children =
      node.children.length === 0 ? undefined : node.children.map(render);
    const look = {
      ...props,
      actions: actions === undefined ? undefined : render(actions),
      children,
    };
    return isOpen === undefined
      ? SideNavItem(h, look)
      : SideNavItem(h, { ...look, collapsible: { props: { open: isOpen } } });
  },
  SideNavSection: (h, node, render) =>
    SideNavSection(h, { ...node.props, children: node.children.map(render) }),
  SideNavHeading: (h, node, render) => {
    const { icon, menu, headingHref, ...props } = node.props;
    const look = {
      ...props,
      icon: icon === undefined ? undefined : render(icon),
    };
    return menu === undefined
      ? SideNavHeading(h, { ...look, headingHref })
      : SideNavHeading(h, { ...look, headingHref, menu: menu.props });
  },
};
