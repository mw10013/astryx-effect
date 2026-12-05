import { Thumbnail } from "@astryxdesign/core/Thumbnail";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Thumbnail: (node) => createElement(loose(Thumbnail), node.props),
};
