import { Blockquote } from "@astryxdesign/core/Blockquote";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Blockquote: (node) =>
    createElement(loose(Blockquote), node.props, ...node.children),
};
