import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  CollapsibleGroup: ({ props: { items, ...props } }) =>
    createElement(
      loose(CollapsibleGroup),
      { type: "multiple", ...props },
      ...items.map(({ body, ...item }) =>
        createElement(loose(Collapsible), { key: item.value, ...item }, body),
      ),
    ),
};
