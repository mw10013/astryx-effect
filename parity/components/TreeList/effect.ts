import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Icon } from "#astryx-effect/Icon.ts";
import { TreeList, type TreeListItemData } from "#astryx-effect/TreeList.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

import type { TreeItemCase } from "./cases.ts";

const TreeListCaseMessage = UiSchema.TaggedEnum({ Pressed: {} });

const TreeListCase = Html.component({
  name: "TreeListCase",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({}),
  message: TreeListCaseMessage,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const { items, ...props } = (h.props.node as NodeOf<"TreeList">).props;
    const toItem = ({
      startContent,
      isPressable,
      children,
      ...item
    }: TreeItemCase): TreeListItemData<typeof TreeListCaseMessage.Type> => ({
      ...item,
      startContent: startContent && Icon(h, { icon: startContent, size: "sm" }),
      onPress: isPressable === true ? TreeListCaseMessage.Pressed() : undefined,
      children: children?.map(toItem),
    });
    return TreeList(h, { ...props, items: items.map(toItem) });
  },
});

export const renderers: Renderers = {
  TreeList: (h, node) => TreeListCase(h, { props: { node } }),
};
