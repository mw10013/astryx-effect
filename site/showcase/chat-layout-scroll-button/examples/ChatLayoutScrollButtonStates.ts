import { ChatLayoutScrollButton } from "astryx-effect/ChatLayoutScrollButton.ts";
import { Switch } from "astryx-effect/Switch.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Message = UiSchema.TaggedEnum({
  ToggledAway: {},
  ToggledUnread: {},
  PressedToEnd: {},
});

export const ChatLayoutScrollButtonStates = Html.component({
  name: "ChatLayoutScrollButtonStates",
  model: Schema.Struct({ isAway: Schema.Boolean, isUnread: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ isAway: true, isUnread: true }),
  update: {
    ToggledAway: ($) => $.evolve({ isAway: (isAway) => !isAway }),
    ToggledUnread: ($) => $.evolve({ isUnread: (isUnread) => !isUnread }),
    PressedToEnd: ($) => $.evolve({ isAway: false, isUnread: false }),
  },
  view: (h, { isAway, isUnread }) =>
    VStack(h, { gap: 4 }).children(
      Switch(h, {
        key: "away",
        label: "The reader has scrolled up",
        props: { checked: isAway },
        onToggle: () => Message.ToggledAway(),
      }),
      Switch(h, {
        key: "unread",
        label: "A message arrived since",
        props: { checked: isUnread },
        onToggle: () => Message.ToggledUnread(),
      }),
      ChatLayoutScrollButton(h, {
        isVisible: isAway || isUnread,
        label: isUnread ? "New messages" : undefined,
        onPress: Message.PressedToEnd(),
      }),
    ),
});
