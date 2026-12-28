import { MediaTheme } from "@astryxdesign/core/theme";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  MediaTheme: ({ props: { surface, ...props }, children }, render) =>
    createElement(
      "div",
      { style: { background: surface, padding: 16 } },
      createElement(loose(MediaTheme), props, ...children.map(render)),
    ),
};
