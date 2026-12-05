import { Kbd } from "@astryxdesign/core/Kbd";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Kbd: (node) => createElement(loose(Kbd), node.props),
};
