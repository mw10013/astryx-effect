import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { createElement, Fragment } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  EmptyState: (node, render) =>
    createElement(loose(EmptyState), {
      ...node.props,
      icon:
        node.props.icon === undefined
          ? undefined
          : createElement(Icon, {
              icon: glyphComponent(node.props.icon),
              size: "lg",
            }),
      actions:
        node.children.length === 0
          ? undefined
          : createElement(Fragment, null, ...node.children.map(render)),
    }),
};
