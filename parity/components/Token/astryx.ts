import { Icon } from "@astryxdesign/core/Icon";
import { Token } from "@astryxdesign/core/Token";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, lucide } from "#parity/shared/astryx.ts";

const noop = () => undefined;

export const renderers: Renderers = {
  Token: (node) => {
    const { icon, isPressable, isRemovable, ...props } = node.props;
    return createElement(loose(Token), {
      ...props,
      icon:
        icon === undefined
          ? undefined
          : createElement(Icon, { icon: lucide(icon), size: "xsm" }),
      onClick: isPressable === true ? noop : undefined,
      onRemove: isRemovable === true ? noop : undefined,
    });
  },
};
