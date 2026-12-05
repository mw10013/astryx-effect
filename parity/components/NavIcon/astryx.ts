import { Icon } from "@astryxdesign/core/Icon";
import { NavIcon } from "@astryxdesign/core/NavIcon";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { lucide } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  NavIcon: (node) =>
    createElement(NavIcon, {
      icon: createElement(Icon, { icon: lucide(node.props.icon), size: "sm" }),
    }),
};
