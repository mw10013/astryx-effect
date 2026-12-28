import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "#astryx-effect/Button.ts";
import { Icon } from "#astryx-effect/Icon.ts";
import { Item } from "#astryx-effect/Item.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

const ItemCaseMessage = UiSchema.TaggedEnum({ Pressed: {} });

/** The row with a message for its press, which changes nothing. */
const ItemCase = Html.component({
  name: "ItemCase",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({}),
  message: ItemCaseMessage,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const { startContent, button, isPressable, ...props } = (
      h.props.node as NodeOf<"Item">
    ).props;
    return Item(h, {
      ...props,
      startContent:
        startContent === undefined
          ? undefined
          : Icon(h, { icon: startContent, size: "sm" }),
      endContent:
        button === undefined
          ? props.endContent
          : Button(h, { label: button, size: "sm" }),
      onPress: isPressable === true ? ItemCaseMessage.Pressed() : undefined,
    });
  },
});

export const renderers: Renderers = {
  Item: (h, node) => ItemCase(h, { props: { node } }),
};
