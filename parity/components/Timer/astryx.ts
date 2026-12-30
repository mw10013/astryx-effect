import { Timer } from "@astryxdesign/core/Timer";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Timer: (node) =>
    createElement(loose(Timer), {
      ...node.props,
      startTime: 4_102_444_800_000,
    }),
};
