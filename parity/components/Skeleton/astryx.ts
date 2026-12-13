import { Skeleton } from "@astryxdesign/core/Skeleton";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Skeleton: (node) => createElement(loose(Skeleton), node.props),
};
