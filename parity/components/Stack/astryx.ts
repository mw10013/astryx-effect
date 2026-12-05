import { Stack } from "@astryxdesign/core/Stack";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Stack: (node, render) =>
    createElement(loose(Stack), node.props, ...node.children.map(render)),
};
