import { Badge } from "astryx-effect/Badge.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Item } from "astryx-effect/Item.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { Check as CheckSvg } from "lucide-static";

const Check = svg(CheckSvg);

const ItemSwipeMessage = UiSchema.TaggedEnum({ Toggled: {} });

export const ItemSwipe = Html.component({
  name: "ItemSwipe",
  model: Schema.Struct({ isDone: Schema.Boolean }),
  message: ItemSwipeMessage,
}).make({
  init: () => ({ isDone: false }),
  update: ($) => $.evolve({ isDone: (isDone) => !isDone }),
  view: (h, { isDone }) =>
    VStack(h, { gap: 2, width: 380, maxWidth: "100%" }).children(
      h.div.style({ overflow: "clip" }).children(
        Item(h, {
          label: "Send the agenda",
          description: "Due today",
          density: "spacious",
          onPress: ItemSwipeMessage.Toggled(),
          endContent: Badge(h, {
            label: isDone ? "Done" : "Open",
            variant: isDone ? "success" : "neutral",
          }),
          swipe: {
            key: "agenda",
            behavior: "commit",
            leading: [
              {
                id: "done",
                label: isDone ? "Reopen" : "Done",
                icon: Icon(h, { icon: Check, color: "inherit" }),
                onActivate: ItemSwipeMessage.Toggled(),
              },
            ],
          },
        }),
      ),
      Text(h, { type: "supporting" }).children("A press does the same."),
    ),
});
