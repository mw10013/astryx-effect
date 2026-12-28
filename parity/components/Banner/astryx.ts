import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, toAstryxButtonProps } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Banner: (node, render) =>
    createElement(
      loose(Banner),
      {
        ...node.props,
        collapsible: node.props.collapsible ?? false,
        icon:
          node.props.icon === undefined
            ? undefined
            : createElement("span", null, node.props.icon),
        endContent: node.props.endContent?.map((button) =>
          createElement(loose(Button), {
            ...toAstryxButtonProps(button),
            key: button.label,
          }),
        ),
      },
      ...node.children.map(render),
    ),
};
