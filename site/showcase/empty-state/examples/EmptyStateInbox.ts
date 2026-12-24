import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as UiSchema from "effect/ui/UiSchema";
import { Inbox as InboxSvg } from "lucide-static";

const Inbox = svg(InboxSvg);

const EmptyStateInboxMessage = UiSchema.TaggedEnum({
  Composed: {},
  Cleared: {},
});

const InboxCard = Html.ref("InboxCard", "div");

const focusInbox = HtmlCommand.Focus.make({ ref: InboxCard }).pipe(
  Command.asNoop,
);

export const EmptyStateInbox = Html.component({
  name: "EmptyStateInbox",
  model: Schema.Struct({ messages: Schema.Array(Schema.String) }),
  message: EmptyStateInboxMessage,
}).make({
  init: () => ({ messages: [] }),
  update: {
    Composed: ($) =>
      $.evolve({
        messages: (messages) => [
          ...messages,
          `Draft ${String(messages.length + 1)}`,
        ],
      }).run(focusInbox),
    Cleared: ($) => $.evolve({ messages: () => [] }).run(focusInbox),
  },
  view: (h, model) =>
    Card(h, { width: 400 })
      .ref(InboxCard)
      .attr("role", "group")
      .attr("aria-label", "Inbox")
      .attr("tabindex", "-1")
      .children(
        model.messages.length === 0
          ? EmptyState(h, {
              icon: Icon(h, { icon: Inbox, size: "lg" }),
              title: "No messages",
              description: "You're all caught up. New messages show up here.",
              actions: Button(h, {
                label: "Compose",
                variant: "primary",
                onPress: EmptyStateInboxMessage.Composed(),
              }),
            })
          : VStack(h, { gap: 2 }).children(
              ...model.messages.map((message) => Text(h).children(message)),
              Button(h, {
                label: "Clear inbox",
                size: "sm",
                onPress: EmptyStateInboxMessage.Cleared(),
              }),
            ),
      ),
});
