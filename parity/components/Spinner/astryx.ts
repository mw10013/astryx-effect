import { Spinner } from "@astryxdesign/core/Spinner";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Spinner: (node) => createElement(loose(Spinner), node.props),
};
