import { AppShell } from "#astryx-effect/AppShell.ts";
import type { Renderers } from "#parity/effect.ts";

import { shellFrame } from "./shell.ts";

export const renderers: Renderers = {
  AppShell: (h, node, render) => {
    const { topNav, banner, sideNav, ...props } = node.props;
    return AppShell(h, {
      ...props,
      topNav: topNav === undefined ? undefined : render(topNav),
      banner: banner === undefined ? undefined : render(banner),
      sideNav:
        sideNav === undefined
          ? undefined
          : (renderMode) =>
              render({ ...sideNav, props: { ...sideNav.props, renderMode } }),
      xstyle: shellFrame.frame,
      children: node.children.map(render),
    });
  },
};
