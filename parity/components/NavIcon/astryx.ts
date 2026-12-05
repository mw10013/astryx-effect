import { Icon } from "@astryxdesign/core/Icon";
import { NavIcon } from "@astryxdesign/core/NavIcon";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  NavIcon: (node) =>
    createElement(NavIcon, {
      icon: createElement(Icon, {
        icon: glyphComponent(node.props.icon),
        size: "sm",
      }),
    }),
};
