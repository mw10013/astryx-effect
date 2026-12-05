import { Button } from "@astryxdesign/core/Button";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, menuRows } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  DropdownMenu: ({ props: { trigger, items, menuWidth } }) =>
    createElement(
      loose(DropdownMenu),
      {
        menuWidth,
        renderTrigger: (props: object) =>
          createElement(loose(Button), { ...props, label: trigger }),
      },
      ...menuRows(items),
    ),
};
