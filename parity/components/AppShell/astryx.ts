import { AppShell } from "@astryxdesign/core/AppShell";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import { shellFrame } from "./shell.ts";

export const renderers: Renderers = {
  AppShell: (node, render) => {
    const { topNav, banner, sideNav, ...props } = node.props;
    return createElement(
      loose(AppShell),
      {
        ...props,
        topNav: topNav === undefined ? undefined : render(topNav),
        banner: banner === undefined ? undefined : render(banner),
        sideNav: sideNav === undefined ? undefined : render(sideNav),
        xstyle: shellFrame.frame,
      },
      ...node.children.map(render),
    );
  },
};
