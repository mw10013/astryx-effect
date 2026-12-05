import { Icon } from "@astryxdesign/core/Icon";
import { List, ListItem } from "@astryxdesign/core/List";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

const noop = () => undefined;

export const renderers: Renderers = {
  List: (node) =>
    createElement(
      loose(List),
      node.props,
      ...node.children.map(
        ({ props: { startContent, isPressable, ...item } }, index) =>
          createElement(loose(ListItem), {
            key: index,
            ...item,
            startContent:
              startContent === undefined
                ? undefined
                : createElement(Icon, {
                    icon: glyphComponent(startContent),
                    size: "sm",
                  }),
            onClick: isPressable === true ? noop : undefined,
          }),
      ),
    ),
};
