import { Code } from "@astryxdesign/core/Code";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Code: (node) => createElement(loose(Code), node.props, ...node.children),
};
