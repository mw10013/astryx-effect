import { Icon } from "@astryxdesign/core/Icon";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, lucide } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Icon: (node) =>
    createElement(loose(Icon), {
      ...node.props,
      icon: lucide(node.props.icon),
    }),
};
