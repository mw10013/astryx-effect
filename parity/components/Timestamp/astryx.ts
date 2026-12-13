import { Timestamp } from "@astryxdesign/core/Timestamp";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Timestamp: (node) => createElement(loose(Timestamp), node.props),
};
