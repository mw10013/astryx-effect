import { Badge } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const BadgeStatusMessage = UiSchema.TaggedEnum({
  ReceivedMessage: {},
  ReadAll: {},
  Fulfilled: {},
});

export const BadgeStatus = Html.component({
  name: "BadgeStatus",
  model: Schema.Struct({ unread: Schema.Number, isFulfilled: Schema.Boolean }),
  message: BadgeStatusMessage,
}).make({
  init: () => ({ unread: 3, isFulfilled: false }),
  update: {
    ReceivedMessage: ($) => $.evolve({ unread: (unread) => unread + 1 }),
    ReadAll: ($) => $.evolve({ unread: () => 0 }),
    Fulfilled: ($) => $.evolve({ isFulfilled: () => true }),
  },
  view: (h, model) =>
    VStack(h, { gap: 4 }).children(
      HStack(h, { gap: 2, vAlign: "center", wrap: "wrap" }).children(
        Button(h, {
          label: "Inbox",
          variant: "secondary",
          endContent:
            model.unread > 0 ? Badge(h, { label: model.unread }) : undefined,
          onPress: BadgeStatusMessage.ReadAll(),
        }),
        Button(h, {
          label: "New message",
          variant: "ghost",
          onPress: BadgeStatusMessage.ReceivedMessage(),
        }),
      ),
      HStack(h, { gap: 2, vAlign: "center", wrap: "wrap" }).children(
        Text(h, {}).children("Order #1042"),
        model.isFulfilled
          ? Badge(h, { variant: "success", label: "Fulfilled" })
          : Badge(h, { variant: "warning", label: "Unfulfilled" }),
        Button(h, {
          label: "Fulfill",
          size: "sm",
          variant: "secondary",
          props: { disabled: model.isFulfilled },
          onPress: BadgeStatusMessage.Fulfilled(),
        }),
      ),
    ),
});
