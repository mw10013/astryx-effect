import { Icon } from "@astryxdesign/core/Icon";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  TabList: (node) =>
    createElement(
      loose(TabList),
      { ...node.props, role: "tablist", onChange: () => undefined },
      ...node.children.map(({ props: { icon, ...tab } }) =>
        createElement(loose(Tab), {
          ...tab,
          key: tab.value,
          icon:
            icon === undefined
              ? undefined
              : createElement(Icon, { icon: glyphComponent(icon), size: "sm" }),
        }),
      ),
    ),
};
