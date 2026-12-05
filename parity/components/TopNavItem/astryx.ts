import { Icon } from "@astryxdesign/core/Icon";
import { TopNavItem } from "@astryxdesign/core/TopNav";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, lucide } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  TopNavItem: (node) =>
    createElement(loose(TopNavItem), {
      ...node.props,
      icon:
        node.props.icon === undefined
          ? undefined
          : createElement(Icon, { icon: lucide(node.props.icon), size: "sm" }),
    }),
};
