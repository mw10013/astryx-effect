import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Icon } from "#astryx-effect/Icon.ts";
import { Token } from "#astryx-effect/Token.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

const TokenCaseMessage = UiSchema.TaggedEnum({ Pressed: {}, Removed: {} });

/** The token with messages for its actions, which change nothing. */
const TokenCase = Html.component({
  name: "TokenCase",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({}),
  message: TokenCaseMessage,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const { icon, href, isPressable, isRemovable, ...props } = (
      h.props.node as NodeOf<"Token">
    ).props;
    return Token(h, {
      ...props,
      icon: icon === undefined ? undefined : Icon(h, { icon, size: "xsm" }),
      ...(href === undefined
        ? {
            onPress:
              isPressable === true ? TokenCaseMessage.Pressed() : undefined,
          }
        : { href }),
      onRemove: isRemovable === true ? TokenCaseMessage.Removed() : undefined,
    });
  },
});

export const renderers: Renderers = {
  Token: (h, node) => TokenCase(h, { props: { node } }),
};
