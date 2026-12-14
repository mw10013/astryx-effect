import { InfoTip } from "@astryxdesign/core/InfoTip";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";

export const renderers: Renderers = {
  InfoTip: (node) => createElement(InfoTip, node.props),
};
