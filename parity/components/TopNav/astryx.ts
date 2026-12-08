import {
  TopNav,
  TopNavHeading,
  TopNavRenderContext,
} from "@astryxdesign/core/TopNav";
import { createElement, Fragment } from "react";

import type { Render, Renderers } from "#parity/astryx.ts";
import type { Child } from "#parity/cases.ts";
import { loose } from "#parity/shared/astryx.ts";

const slot = (children: readonly Child[] | undefined, render: Render) =>
  children === undefined
    ? undefined
    : createElement(Fragment, null, ...children.map(render));

export const renderers: Renderers = {
  TopNav: (node, render) => {
    const {
      heading,
      startContent,
      centerContent,
      endContent,
      renderMode,
      ...props
    } = node.props;
    const topNav = createElement(loose(TopNav), {
      ...props,
      heading: heading === undefined ? undefined : render(heading),
      startContent: slot(startContent, render),
      centerContent: slot(centerContent, render),
      endContent: slot(endContent, render),
    });
    // Without a mode, the one an enclosing AppShell hands it.
    return renderMode === undefined
      ? topNav
      : createElement(
          TopNavRenderContext.Provider,
          { value: renderMode },
          topNav,
        );
  },
  TopNavHeading: (node, render) => {
    const { logo, menu, ...props } = node.props;
    return createElement(loose(TopNavHeading), {
      ...props,
      logo: logo === undefined ? undefined : render(logo),
      menu: menu === undefined ? undefined : render(menu),
    });
  },
};
