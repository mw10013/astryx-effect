import { Icon } from "@astryxdesign/core/Icon";
import {
  TopNav,
  TopNavMegaMenu,
  TopNavMegaMenuFeaturedCard,
  TopNavMegaMenuItem,
  TopNavRenderContext,
} from "@astryxdesign/core/TopNav";
import { createElement, Fragment } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  TopNavMegaMenu: ({ props: { place, label, items, featured } }) => {
    const menu = createElement(loose(TopNavMegaMenu), {
      label,
      items: createElement(
        Fragment,
        null,
        ...items.map(({ icon, ...item }) =>
          createElement(loose(TopNavMegaMenuItem), {
            ...item,
            icon:
              icon === undefined
                ? undefined
                : createElement(Icon, { icon: glyphComponent(icon) }),
          }),
        ),
      ),
      featured:
        featured === undefined
          ? undefined
          : createElement(loose(TopNavMegaMenuFeaturedCard), { ...featured }),
    });
    return place === "drawer"
      ? createElement(TopNavRenderContext.Provider, { value: "drawer" }, menu)
      : createElement(loose(TopNav), { [`${place}Content`]: menu });
  },
};
