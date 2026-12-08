import { Icon } from "@astryxdesign/core/Icon";
import { Tab, TabList, TabMenu } from "@astryxdesign/core/TabList";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  TabMenu: ({ props: { value, size, hasDivider, label, tabs, options } }) =>
    createElement(
      loose(TabList),
      { value, size, hasDivider, role: "tablist", onChange: () => undefined },
      ...tabs.map((tab) =>
        createElement(loose(Tab), { ...tab, key: tab.value }),
      ),
      createElement(loose(TabMenu), {
        key: "menu",
        label,
        options: options.map(({ icon, ...option }) => ({
          ...option,
          icon:
            icon === undefined
              ? undefined
              : createElement(Icon, {
                  icon: glyphComponent(icon),
                  size: "sm",
                  color: "secondary",
                }),
        })),
      }),
    ),
};
