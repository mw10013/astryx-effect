import { Icon } from "@astryxdesign/core/Icon";
import { TopNavItem, TopNavRenderContext } from "@astryxdesign/core/TopNav";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  // The port's `renderMode`, which Astryx reads from its TopNav's context;
  // without one, the mode an enclosing TopNav hands it.
  TopNavItem: ({ props: { renderMode, ...props }, children }, render) => {
    const item = createElement(
      loose(TopNavItem),
      {
        ...props,
        icon:
          props.icon === undefined
            ? undefined
            : createElement(Icon, {
                icon: glyphComponent(props.icon),
                size: "sm",
              }),
      },
      ...children.map(render),
    );
    return renderMode === undefined
      ? item
      : createElement(
          TopNavRenderContext.Provider,
          { value: renderMode === "drawer-content" ? "drawer" : "default" },
          item,
        );
  },
};
