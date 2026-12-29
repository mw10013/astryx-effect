import { Citation } from "@astryxdesign/core/Citation";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Citation: ({ props }) => createElement(loose(Citation), props),
};
