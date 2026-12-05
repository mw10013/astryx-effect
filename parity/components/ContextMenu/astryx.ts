import { Button } from "@astryxdesign/core/Button";
import { ContextMenu } from "@astryxdesign/core/ContextMenu";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, menuRows } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ContextMenu: ({ props: { area, items, size, menuWidth } }) =>
    createElement(
      loose(ContextMenu),
      { size, menuWidth, menuContent: menuRows(items) },
      createElement(loose(Button), { label: area }),
    ),
};
