import { Icon } from "@astryxdesign/core/Icon";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  StatusDot: (node) =>
    createElement(loose(StatusDot), {
      ...node.props,
      icon:
        node.props.icon === undefined
          ? undefined
          : createElement(Icon, {
              icon: glyphComponent(node.props.icon),
              size: "xsm",
            }),
    }),
};
