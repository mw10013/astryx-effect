import { AppShell } from "#astryx-effect/AppShell.ts";
import type { Renderers } from "#parity/effect.ts";

import { shellFrame } from "./shell.ts";

export const renderers: Renderers = {
  AppShell: (h, node, render) => {
    const { topNav, banner, sideNav, ...props } = node.props;
    return AppShell(h, {
      ...props,
      // A TopNav takes the phone bar's menu button, as Astryx's does.
      topNav:
        topNav === undefined
          ? undefined
          : topNav.component === "TopNav"
            ? () => render(topNav)
            : render(topNav),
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
