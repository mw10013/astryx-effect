import { Outline } from "@astryxdesign/core/Outline";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Outline: ({ props }) => createElement(loose(Outline), props),
};
