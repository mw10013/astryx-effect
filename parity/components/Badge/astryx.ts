import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Badge: (node) =>
    createElement(loose(Badge), {
      ...node.props,
      icon:
        node.props.icon === undefined
          ? undefined
          : createElement(Icon, {
              icon: glyphComponent(node.props.icon),
              size: "sm",
            }),
    }),
};
