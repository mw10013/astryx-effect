import { Divider } from "@astryxdesign/core/Divider";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Divider: (node) => createElement(loose(Divider), node.props),
};
