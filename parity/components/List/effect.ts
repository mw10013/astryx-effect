import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Icon } from "#astryx-effect/Icon.ts";
import { List } from "#astryx-effect/List.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

const ListCaseMessage = UiSchema.TaggedEnum({ Pressed: {} });

/** The list with a message for each pressable row, which changes nothing. */
const ListCase = Html.component({
  name: "ListCase",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({}),
  message: ListCaseMessage,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const node = h.props.node as NodeOf<"List">;
    return List(
      h,
      node.props,
      node.children.map(
        ({ props: { startContent, isPressable, ...item } }) => ({
          ...item,
          startContent:
            startContent === undefined
              ? undefined
              : Icon(h, { icon: startContent, size: "sm" }),
          onPress: isPressable === true ? ListCaseMessage.Pressed() : undefined,
        }),
      ),
    );
  },
});

export const renderers: Renderers = {
  List: (h, node) => ListCase(h, { props: { node } }),
};
