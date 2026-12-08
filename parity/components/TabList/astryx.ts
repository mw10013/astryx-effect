import { Icon } from "@astryxdesign/core/Icon";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { createElement } from "react";

import type { Glyph } from "#astryx-effect/glyph.ts";
import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

const smallIcon = (icon: Glyph) =>
  createElement(Icon, { icon: glyphComponent(icon), size: "sm" });

export const renderers: Renderers = {
  TabList: (node) =>
    createElement(
      loose(TabList),
      { ...node.props, role: "tablist", onChange: () => undefined },
      ...node.children.map(
        ({ props: { icon, selectedIcon, endContent, disabled, ...tab } }) =>
          createElement(loose(Tab), {
            ...tab,
            key: tab.value,
            isDisabled: disabled,
            endContent:
              endContent === undefined
                ? undefined
                : createElement("span", null, endContent),
            icon: icon === undefined ? undefined : smallIcon(icon),
            selectedIcon:
              selectedIcon === undefined ? undefined : smallIcon(selectedIcon),
          }),
      ),
    ),
};
