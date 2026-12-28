import { Icon } from "@astryxdesign/core/Icon";
import { TreeList } from "@astryxdesign/core/TreeList";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

import type { TreeItemCase } from "./cases.ts";

const noop = () => undefined;

const toItem = ({
  startContent,
  isPressable,
  children,
  ...item
}: TreeItemCase): Record<string, unknown> => ({
  ...item,
  startContent:
    startContent === undefined
      ? undefined
      : createElement(Icon, { icon: glyphComponent(startContent), size: "sm" }),
  onClick: isPressable === true ? noop : undefined,
  children: children?.map(toItem),
});

export const renderers: Renderers = {
  TreeList: ({ props: { items, ...props } }) =>
    createElement(loose(TreeList), { ...props, items: items.map(toItem) }),
};
