import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { Avatar, resolveAvatarSize } from "astryx-effect/Avatar.ts";
import { Button } from "astryx-effect/Button.ts";
import {
  CollapsibleGroup,
  CollapsibleGroupItem,
} from "astryx-effect/CollapsibleGroup.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Lightbox } from "astryx-effect/Lightbox.ts";
import { Text } from "astryx-effect/Text.ts";
import { Thumbnail } from "astryx-effect/Thumbnail.ts";
import { Token } from "astryx-effect/Token.ts";
import { Toolbar, type ToolbarParts } from "astryx-effect/Toolbar.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  ArrowLeft as ArrowLeftSvg,
  Users as UsersSvg,
  X as XSvg,
} from "lucide-static";

import {
  ACTION,
  type Action,
  ActionIcon,
  DirectionalIcon,
  THREAD_ACTIONS,
} from "./actions.ts";
import { Paperclip, PRIORITY_TOKEN } from "./columns.ts";
import {
  type Conversation,
  findConversation,
  type ThreadMessage,
  threadMessages,
} from "./data.ts";

const ArrowLeft = svg(ArrowLeftSvg);
const Users = svg(UsersSvg);
const X = svg(XSvg);

const MESSAGE_GAP = 3;

/** The widest a message's prose runs, however wide the pane. */
const MESSAGE_WIDTH = 680;

const styles = stylex.create({
  gutter: { flexShrink: 0 },
});

/** The avatar's column, so what follows lines up with the sender's name. */
const gutter = <M>(h: Html.H<M>) =>
  VStack(h, { width: resolveAvatarSize("md"), xstyle: styles.gutter });

const ThreadHistoryMessage = UiSchema.TaggedEnum({
  ToggledMessages: { open: Schema.Array(Schema.String) },
  PressedAttachment: { messageId: Schema.String, index: Schema.Number },
  MovedLightbox: { index: Schema.Number },
  ClosedLightbox: {},
});

/** One thread's messages. Key it by the thread, so each opens at its newest. */
const ThreadHistory = Html.component({
  name: "TableInboxThread",
  props: Schema.Struct({ conversationId: Schema.String }),
  model: Schema.Struct({
    openMessages: Schema.Array(Schema.String),
    isLightboxOpen: Schema.Boolean,
    /** Whose attachments the lightbox shows, kept while it closes. */
    lightboxMessageId: Schema.NullOr(Schema.String),
    lightboxIndex: Schema.Number,
  }),
  message: ThreadHistoryMessage,
}).make({
  init: ({ props }) => ({
    openMessages: [props.conversationId],
    isLightboxOpen: false,
    lightboxMessageId: null,
    lightboxIndex: 0,
  }),
  update: {
    ToggledMessages: ($, { open }) => $.evolve({ openMessages: () => open }),
    PressedAttachment: ($, { messageId, index }) =>
      $.evolve({
        isLightboxOpen: true,
        lightboxMessageId: () => messageId,
        lightboxIndex: index,
      }),
    MovedLightbox: ($, { index }) => $.evolve({ lightboxIndex: index }),
    ClosedLightbox: ($) => $.evolve({ isLightboxOpen: false }),
  },
  view: (h, model) => {
    const conversation = findConversation(h.props.conversationId);
    if (conversation === undefined) return h.div;
    const messages = threadMessages(conversation);

    const attachments = ({ id, attachments: files = [] }: ThreadMessage) =>
      files.length > 0 &&
      VStack(h, { gap: 2 }).children(
        HStack(h, { gap: 1, vAlign: "center" }).children(
          Icon(h, { icon: Paperclip, size: "sm", color: "gray" }),
          Text(h, { type: "supporting", color: "secondary" }).children(
            `${String(files.length)} attachment${files.length === 1 ? "" : "s"}`,
          ),
        ),
        HStack(h, { gap: 2, wrap: "wrap" }).children(
          files.map((file, index) =>
            Thumbnail(h, {
              key: file.id,
              src: file.src,
              alt: `Preview of ${file.name}`,
              label: file.name,
              onPress: ThreadHistoryMessage.PressedAttachment({
                messageId: id,
                index,
              }),
            }),
          ),
        ),
      );

    const shown = messages.find(({ id }) => id === model.lightboxMessageId);

    return VStack(h).children(
      CollapsibleGroup(
        h,
        {
          density: "spacious",
          props: { multiple: true, value: model.openMessages },
          onEmit: {
            Toggled: ({ value }) =>
              ThreadHistoryMessage.ToggledMessages({ open: value }),
          },
        },
        (group) => [
          VStack(h, { gap: 2 }).children(
            messages.map((message) =>
              CollapsibleGroupItem(h, {
                key: message.id,
                group,
                props: { value: message.id },
                trigger: HStack(h, {
                  gap: MESSAGE_GAP,
                  vAlign: "center",
                  paddingInlineEnd: 2,
                }).children(
                  Avatar(h, { name: message.sender }),
                  VStack(h, {
                    gap: 0.5,
                    xstyle: stackItem({ size: "fill" }),
                  }).children(
                    Text(h, { maxLines: 1, weight: "semibold" }).children(
                      message.sender,
                    ),
                    Text(h, {
                      maxLines: 1,
                      type: "supporting",
                      color: "secondary",
                    }).children(message.senderEmail),
                  ),
                  Text(h, { type: "supporting", color: "secondary" }).children(
                    message.receivedFull,
                  ),
                ),
                children: HStack(h, { gap: MESSAGE_GAP }).children(
                  gutter(h),
                  VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(
                    VStack(h, { gap: 3, maxWidth: MESSAGE_WIDTH }).children(
                      message.body.map((paragraph) =>
                        Text(h).children(paragraph),
                      ),
                      attachments(message),
                    ),
                  ),
                ),
              }),
            ),
          ),
        ],
      ),
      Lightbox(h, {
        media: (shown?.attachments ?? []).map(({ name, src }) => ({
          src,
          alt: `Attachment: ${name}`,
          caption: name,
        })),
        hasZoom: true,
        index: model.lightboxIndex,
        onIndexChange: (index) => ThreadHistoryMessage.MovedLightbox({ index }),
        props: { open: model.isLightboxOpen },
        onEmit: {
          RequestedOpen: () => undefined,
          RequestedClose: () => ThreadHistoryMessage.ClosedLightbox(),
          Settled: () => undefined,
        },
      }),
    );
  },
});

export const BackToInbox = Html.ref("TableInbox.back", "button");

export interface ConversationPaneOptions<M> {
  readonly conversation: Conversation;
  /** In place of the list, rather than beside it. */
  readonly isFullWidth: boolean;
  readonly onClose: M;
  readonly onAction: (action: Action) => M;
  readonly onReply: (isReplyAll: boolean) => M;
}

export const ConversationPane = <M>(
  h: Html.H<M>,
  options: ConversationPaneOptions<M>,
) => {
  const { conversation, isFullWidth, onClose, onAction, onReply } = options;
  const { id, subject, priority, tags } = conversation;
  const level = PRIORITY_TOKEN[priority];

  const threadActions = (toolbar: ToolbarParts) =>
    THREAD_ACTIONS.map((action) =>
      Tooltip(h, {
        key: `pane-${action}`,
        content: ACTION[action].label,
        view: (tooltip) =>
          IconButton(h, {
            label: `${ACTION[action].label} — ${subject}`,
            variant: "ghost",
            icon: ActionIcon(h, action),
            tooltip: tooltip.trigger,
            element: toolbar.button({
              element: h.button.on("click", onAction(action)),
              value: action,
            }),
          }),
      }),
    );
  const actionItems = THREAD_ACTIONS.map((value) => ({ value }));

  const header = isFullWidth
    ? [
        Toolbar(h, {
          key: "pane-toolbar-full",
          label: "Conversation",
          props: { items: [{ value: "back" }, ...actionItems] },
          startContent: (toolbar) =>
            Button(h, {
              label: "Inbox",
              variant: "ghost",
              icon: DirectionalIcon(h, ArrowLeft),
              element: toolbar.button({
                element: h.button.ref(BackToInbox).on("click", onClose),
                value: "back",
              }),
            }),
          endContent: threadActions,
        }),
        VStack(h, { paddingBlockEnd: 3 }).children(
          Heading(h, {
            key: "pane-subject",
            level: 3,
            accessibilityLevel: 2,
            maxLines: 2,
            hasTruncateTooltip: true,
          }).children(subject),
        ),
      ]
    : // The heading has no padding of its own to reach the 24px line below it,
      // and the close button has.
      VStack(h, {
        paddingBlockStart: 4,
        paddingInlineStart: 3,
        paddingInlineEnd: 2,
      }).children(
        Toolbar(h, {
          key: "pane-toolbar",
          label: "Conversation",
          props: { items: [...actionItems, { value: "close" }] },
          startContent: () =>
            Heading(h, {
              key: "pane-subject",
              level: 2,
              maxLines: 2,
              hasTruncateTooltip: true,
            }).children(subject),
          endContent: (toolbar) => [
            ...threadActions(toolbar),
            Tooltip(h, {
              key: "pane-close",
              content: "Close",
              view: (tooltip) =>
                IconButton(h, {
                  label: "Close conversation",
                  variant: "ghost",
                  icon: Icon(h, { icon: X, size: "sm" }),
                  tooltip: tooltip.trigger,
                  element: toolbar.button({
                    element: h.button.on("click", onClose),
                    value: "close",
                  }),
                }),
            }),
          ],
        }),
      );

  return VStack(h, { height: "100%" }).children(
    header,
    VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(
      VStack(h, {
        paddingInline: isFullWidth ? 0 : 6,
        paddingBlockEnd: isFullWidth ? 0 : 6,
        gap: 4,
        isScrollable: true,
        height: "100%",
      })
        // A thread opens at its top, not where the last one was scrolled to.
        .key(id)
        .children(
          HStack(h, { gap: 2, vAlign: "center", wrap: "wrap" }).children(
            level && Token(h, { size: "sm", ...level }),
            tags.map((tag) => Token(h, { size: "sm", label: tag })),
          ),
          ThreadHistory(h, { key: id, props: { conversationId: id } }),
          HStack(h, { gap: MESSAGE_GAP }).children(
            gutter(h),
            HStack(h, { gap: 2 }).children(
              Button(h, {
                label: "Reply",
                variant: "primary",
                icon: ActionIcon(h, "reply"),
                onPress: onReply(false),
              }),
              Button(h, {
                label: "Reply all",
                variant: "secondary",
                icon: Icon(h, { icon: Users, size: "sm" }),
                onPress: onReply(true),
              }),
            ),
          ),
        ),
    ),
  );
};
