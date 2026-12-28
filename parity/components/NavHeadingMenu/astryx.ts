import { Divider } from "@astryxdesign/core/Divider";
import { NavHeadingMenu, NavHeadingMenuItem } from "@astryxdesign/core/NavMenu";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  NavHeadingMenu: (node) => {
    const { items, ...props } = node.props;
    return createElement(
      loose(NavHeadingMenu),
      props,
      ...items.map((option, index) => {
        if ("type" in option)
          return option.type === "content"
            ? option.content
            : createElement(Divider, { key: index });
        const { icon, ...item } = option;
        return createElement(loose(NavHeadingMenuItem), {
          ...item,
          key: index,
          icon: icon === undefined ? undefined : glyphComponent(icon),
        });
      }),
    );
  },
};
