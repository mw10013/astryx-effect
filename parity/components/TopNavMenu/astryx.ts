import { Icon } from "@astryxdesign/core/Icon";
import { TopNavMenu } from "@astryxdesign/core/TopNav";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  TopNavMenu: ({ props: { label, items } }) =>
    createElement(loose(TopNavMenu), {
      label,
      items: items.map(({ icon, ...item }) => ({
        ...item,
        icon:
          icon === undefined
            ? undefined
            : createElement(Icon, { icon: glyphComponent(icon) }),
      })),
    }),
};
