import { CommentPin } from "astryx-effect/CommentPin.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const participants = [
  { id: "ada", name: "Ada Lovelace" },
  { id: "grace", name: "Grace Hopper" },
  { id: "alan", name: "Alan Turing" },
  { id: "kat", name: "Katherine Johnson" },
] as const;

const Message = UiSchema.TaggedEnum({ Toggled: {} });

export const CommentPinReview = Html.component({
  name: "CommentPinReview",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ open: false }),
  update: ($) => $.evolve({ open: !$.model.open }),
  view: (h, { open }) =>
    VStack(h, { gap: 3 }).children(
      HStack(h, { gap: 3, vAlign: "center" }).children(
        CommentPin(h, {
          key: "open",
          label: "Open four review threads, two unread",
          participants,
          threadCount: 4,
          unreadCount: 2,
          isHighlighted: open,
          onPress: Message.Toggled(),
          element: h.button.attr("aria-expanded", open ? "true" : "false"),
        }),
        CommentPin(h, {
          key: "archived",
          label: "Archived review thread",
          participants: [participants[0]],
          isDisabled: true,
        }),
      ),
      open &&
        Text(h, { as: "p" }).children(
          "Ada asked for a shorter onboarding checklist.",
        ),
    ),
});
