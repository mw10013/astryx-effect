import { Thumbnail } from "@astryxdesign/core/Thumbnail";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

const noop = () => undefined;

export const renderers: Renderers = {
  Thumbnail: (node) => {
    const { isOpenable, isRemovable, ...props } = node.props;
    return createElement(loose(Thumbnail), {
      ...props,
      onClick: isOpenable === true ? noop : undefined,
      onRemove: isRemovable === true ? noop : undefined,
    });
  },
};
