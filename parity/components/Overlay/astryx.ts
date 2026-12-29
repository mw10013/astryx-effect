import { Overlay } from "@astryxdesign/core/Overlay";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import { base, caption } from "./cases.ts";

export const renderers: Renderers = {
  Overlay: (node, render) =>
    createElement(
      loose(Overlay),
      { ...node.props, content: render(caption) },
      render(base),
    ),
};
