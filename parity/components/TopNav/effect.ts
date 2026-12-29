import { TopNav } from "#astryx-effect/TopNav.ts";
import { TopNavHeading } from "#astryx-effect/TopNavHeading.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  TopNav: (h, node, render) => {
    const { heading, startContent, centerContent, endContent, ...props } =
      node.props;
    return TopNav(h, {
      ...props,
      heading: heading === undefined ? undefined : render(heading),
      startContent: startContent?.map(render),
      centerContent: centerContent?.map(render),
      endContent: endContent?.map(render),
    });
  },
  TopNavHeading: (h, node, render) => {
    const { logo, menu, headingHref, ...props } = node.props;
    const look = {
      ...props,
      logo: logo === undefined ? undefined : render(logo),
    };
    return menu === undefined
      ? TopNavHeading(h, { ...look, headingHref })
      : TopNavHeading(h, { ...look, headingHref, menu: menu.props });
  },
};
