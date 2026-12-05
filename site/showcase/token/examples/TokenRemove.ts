import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { Token } from "astryx-effect/Token.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const TAGS = ["Effect", "TypeScript", "StyleX", "Astryx", "Vite"];

const TokenRemoveMessage = UiSchema.TaggedEnum({
  RemovedTag: { tag: Schema.String },
  Reset: {},
});

export const TokenRemove = Html.component({
  name: "TokenRemove",
  model: Schema.Struct({ tags: Schema.Array(Schema.String) }),
  message: TokenRemoveMessage,
}).make({
  init: () => ({ tags: TAGS }),
  update: {
    RemovedTag: ($, { tag }) =>
      $.evolve({ tags: (tags) => tags.filter((kept) => kept !== tag) }),
    Reset: ($) => $.evolve({ tags: () => TAGS }),
  },
  view: (h, model) =>
    VStack(h, { gap: 3, hAlign: "center" }).children(
      model.tags.length === 0
        ? Text(h, { color: "secondary" }).children("No tags")
        : HStack(h, { gap: 2, wrap: "wrap", hAlign: "center" }).children(
            ...model.tags.map((tag) =>
              Token(h, {
                label: tag,
                color: "teal",
                onRemove: TokenRemoveMessage.RemovedTag({ tag }),
              }),
            ),
          ),
      Button(h, {
        label: "Reset",
        size: "sm",
        props: { disabled: model.tags.length === TAGS.length },
        onPress: TokenRemoveMessage.Reset(),
      }),
    ),
});
