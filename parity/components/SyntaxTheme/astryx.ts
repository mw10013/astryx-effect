import { SyntaxTheme } from "@astryxdesign/core/theme";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  SyntaxTheme: ({ props, children }, render) =>
    createElement(loose(SyntaxTheme), props, ...children.map(render)),
};
