import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { Token } from "astryx-effect/Token.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const REASONS = ["Partnership", "Support", "Press", "Careers", "Other"];

const TokenSelectMessage = UiSchema.TaggedEnum({
  PressedReason: { reason: Schema.String },
});

export const TokenSelect = Html.component({
  name: "TokenSelect",
  model: Schema.Struct({ reason: Schema.String }),
  message: TokenSelectMessage,
}).make({
  init: () => ({ reason: "" }),
  update: ($, { reason }) =>
    $.evolve({ reason: (current) => (current === reason ? "" : reason) }),
  view: (h, model) =>
    VStack(h, { gap: 2 }).children(
      Text(h, { type: "label" }).children("What are you reaching out about?"),
      HStack(h, { gap: 2, wrap: "wrap" }).children(
        ...REASONS.map((reason) =>
          Token(h, {
            label: reason,
            color: model.reason === reason ? "blue" : "default",
            onPress: TokenSelectMessage.PressedReason({ reason }),
          }),
        ),
      ),
      Text(h, { type: "supporting", color: "secondary" }).children(
        model.reason === "" ? "Nothing chosen" : `Chosen: ${model.reason}`,
      ),
    ),
});
