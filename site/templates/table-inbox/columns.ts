import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { Avatar } from "astryx-effect/Avatar.ts";
import {
  containerReveal,
  revealedContent,
} from "astryx-effect/containerReveal.ts";
import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { OverflowList } from "astryx-effect/OverflowList.ts";
import { pixel, proportional, type TableColumn } from "astryx-effect/Table.ts";
import { CUT_TEXT } from "astryx-effect/tableCutText.ts";
import { Text } from "astryx-effect/Text.ts";
import { Token, type TokenColor } from "astryx-effect/Token.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";
import { Paperclip as PaperclipSvg } from "lucide-static";

import {
  ACTION,
  type Action,
  ActionIcon,
  ROW_ACTIONS,
  STACKED_ROW_ACTIONS,
} from "./actions.ts";
import type { Conversation, Priority } from "./data.ts";

export const Paperclip = svg(PaperclipSvg);

/** Tokens for a thread's priority, unless it is normal, and its tags. */
export const PRIORITY_TOKEN: Record<
  Priority,
  { readonly label: string; readonly color: TokenColor } | undefined
> = {
  urgent: { label: "Urgent", color: "red" },
  high: { label: "High", color: "orange" },
  normal: undefined,
};

// A small `IconButton` is 28px wide, and `gap: 0.5` is 2px.
const actionsWidth = (count: number) => count * 28 + (count - 1) * 2;

/** The widest time, "Yesterday", after a paperclip and its gap. */
const TIME_WIDTH = 76 + 16 + 4;

/** A cell's inline padding, both sides, at `density: "balanced"`. */
const CELL_INSET = 24;

const styles = stylex.create({
  // In flow, the actions take the whole cell and squeeze the time to nothing.
  claimCell: { flexBasis: "100%", flexShrink: 0 },
  // The paperclip would paint outside its squeezed box.
  time: { overflow: "hidden" },
  // Only the preview gives way to the subject.
  subject: { flexShrink: 0, maxWidth: "100%" },
});

/** Each row reveals its actions once the pointer rests on it. */
export const ROW_REVEAL = containerReveal({ hoverDelay: 90 });

interface ColumnOptions<M> {
  /** Sender over subject in one column, for a list too narrow for more. */
  readonly isStacked: boolean;
  readonly hasTags: boolean;
  /** Without a hover the actions always show, beside the time. */
  readonly isTouch: boolean;
  readonly onAction: (action: Action, conversation: Conversation) => M;
}

export const inboxColumns = <M>(
  h: Html.H<M>,
  { isStacked, hasTags, isTouch, onAction }: ColumnOptions<M>,
): readonly TableColumn<Conversation, M>[] => {
  const actions = isStacked ? STACKED_ROW_ACTIONS : ROW_ACTIONS;
  const width = actionsWidth(actions.length);

  const strong = (conversation: Conversation, text: string) =>
    Text(h, {
      maxLines: 1,
      weight: conversation.isUnread ? "semibold" : "normal",
    })
      .attr(CUT_TEXT, "")
      .children(text);
  const quiet = (text: string) =>
    Text(h, { maxLines: 1, color: "secondary" })
      .attr(CUT_TEXT, "")
      .children(text);

  const received: TableColumn<Conversation, M> = {
    key: "receivedAt",
    header: "Received",
    align: "end",
    width: pixel(
      CELL_INSET +
        (isTouch ? width + 4 + TIME_WIDTH : Math.max(width, TIME_WIDTH)),
    ),
    renderCell: (conversation) =>
      HStack(h, {
        gap: 1,
        vAlign: "center",
        hAlign: "end",
        height: 28,
      }).children(
        HStack(h, {
          gap: 0.5,
          vAlign: "center",
          hAlign: "end",
          xstyle: [revealedContent(), !isTouch && styles.claimCell],
        }).children(
          actions.map((action) =>
            Tooltip(h, {
              key: `${action}-${conversation.id}`,
              content: ACTION[action].label,
              view: (tooltip) =>
                IconButton(h, {
                  label: `${ACTION[action].label} — ${conversation.subject}`,
                  variant: "ghost",
                  size: "sm",
                  icon: ActionIcon(h, action),
                  tooltip: tooltip.trigger,
                  onPress: onAction(action, conversation),
                }),
            }),
          ),
        ),
        HStack(h, {
          gap: 1,
          vAlign: "center",
          hAlign: "end",
          xstyle: [stackItem({ size: "fill" }), styles.time],
        }).children(
          conversation.attachments.length > 0 &&
            Icon(h, {
              icon: Paperclip,
              size: "sm",
              color: "gray",
              label: "Has attachments",
            }),
          Text(h, {
            color: "secondary",
            hasTabularNumbers: true,
            justify: "end",
            maxLines: 1,
            weight: conversation.isUnread ? "semibold" : "normal",
          }).children(conversation.receivedAt),
        ),
      ),
  };

  if (isStacked)
    return [
      {
        key: "conversation",
        header: "Conversation",
        width: proportional(1, { minWidth: 160 }),
        renderCell: (conversation) =>
          VStack(h, { gap: 0.5 }).children(
            strong(conversation, conversation.sender),
            quiet(conversation.subject),
          ),
      },
      received,
    ];

  const tags: TableColumn<Conversation, M> = {
    key: "tags",
    header: "Tags",
    width: pixel(200),
    renderCell: ({ id, priority, tags: names }) => {
      const level = PRIORITY_TOKEN[priority];
      return OverflowList(
        h,
        {
          key: `tags-${id}`,
          gap: 1,
          behavior: "observeParent",
          overflowRenderer: (hidden) =>
            Token(h, {
              size: "sm",
              label: `+${String(hidden.length)}`,
              description: hidden.join(", "),
            }),
        },
        [
          ...(level === undefined ? [] : [level]),
          ...names.map((label) => ({ label, color: undefined })),
        ].map((token) => ({
          value: token.label,
          content: Token(h, { size: "sm", ...token }),
        })),
      );
    },
  };

  return [
    {
      key: "sender",
      header: "From",
      width: pixel(190),
      renderCell: (conversation) =>
        HStack(h, { gap: 2, vAlign: "center" }).children(
          Avatar(h, {
            key: `sender-${conversation.id}`,
            name: conversation.sender,
            size: "sm",
          }),
          strong(conversation, conversation.sender),
        ),
    },
    {
      key: "subject",
      header: "Subject",
      width: proportional(3),
      renderCell: (conversation) =>
        HStack(h, { gap: 2, vAlign: "center" }).children(
          VStack(h, { xstyle: styles.subject }).children(
            strong(conversation, conversation.subject),
          ),
          VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(
            quiet(`— ${conversation.preview}`),
          ),
        ),
    },
    ...(hasTags ? [tags] : []),
    received,
  ];
};
