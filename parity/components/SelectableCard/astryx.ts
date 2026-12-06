import { SelectableCard } from "@astryxdesign/core/SelectableCard";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  SelectableCard: (node, render) =>
    createElement(
      loose(SelectableCard),
      { ...node.props, onChange: () => undefined },
      ...node.children.map(render),
    ),
};
