import { SelectableCard } from "@astryxdesign/core/SelectableCard";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  SelectableCard: ({ props: { isRequired: _, ...props }, children }, render) =>
    createElement(
      loose(SelectableCard),
      { ...props, onChange: () => undefined },
      ...children.map(render),
    ),
};
