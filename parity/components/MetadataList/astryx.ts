import { Icon } from "@astryxdesign/core/Icon";
import {
  MetadataList,
  MetadataListItem,
} from "@astryxdesign/core/MetadataList";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  MetadataList: (node, render) =>
    createElement(
      loose(MetadataList),
      node.props,
      ...node.children.map(({ props: { icon, ...item }, children }, index) =>
        createElement(
          loose(MetadataListItem),
          {
            key: index,
            ...item,
            icon:
              icon === undefined
                ? undefined
                : createElement(Icon, {
                    icon: glyphComponent(icon),
                    size: "sm",
                  }),
          },
          render(children[0]),
        ),
      ),
    ),
};
