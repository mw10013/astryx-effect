import { Icon } from "@astryxdesign/core/Icon";
import { TopNavItem } from "@astryxdesign/core/TopNav";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  TopNavItem: (node, render) =>
    createElement(
      loose(TopNavItem),
      {
        ...node.props,
        icon:
          node.props.icon === undefined
            ? undefined
            : createElement(Icon, {
                icon: glyphComponent(node.props.icon),
                size: "sm",
              }),
      },
      ...node.children.map(render),
    ),
};
