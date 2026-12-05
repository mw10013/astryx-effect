import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ProgressBar: (node) => {
    const { valueText, ...props } = node.props;
    return createElement(loose(ProgressBar), {
      ...props,
      formatValueLabel: valueText === undefined ? undefined : () => valueText,
    });
  },
};
