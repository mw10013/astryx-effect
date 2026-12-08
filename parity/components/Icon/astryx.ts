import { Icon } from "@astryxdesign/core/Icon";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Icon: (node) =>
    createElement(loose(Icon), {
      ...node.props,
      icon:
        typeof node.props.icon === "string"
          ? node.props.icon
          : glyphComponent(node.props.icon),
    }),
};
