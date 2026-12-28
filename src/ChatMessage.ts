// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChatMessage`, ported from Astryx 0.7.35 `Chat/ChatMessage.tsx`: an
 * `<article>` that sets one sender's side, with an optional avatar, name and
 * metadata around the content. The styles are copied, since Astryx keeps them
 * private. The sender and the density reach the bubbles and the metadata row
 * as custom properties, as `chatMessageLook.ts` says.
 *
 * The article is named by a string `name`, else "Message from" and the sender.
 * With a `name` that is not a string, or a name on the first bubble instead,
 * the caller chains `aria-label` on the returned builder.
 *
 * `data-density` is there only for a message with a density of its own; a
 * theme reads the list's from the list.
 */

import {
  colorVars,
  fontWeightVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  type ChatDensity,
  chatDensityStyles,
  type ChatMessageSender,
  chatSenderStyles,
} from "./chatMessageLook.ts";
import { CHAT_MESSAGE_ID_ATTR } from "./chatScroller.ts";
import {
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type { ChatDensity, ChatMessageSender } from "./chatMessageLook.ts";

// Copied from Astryx 0.7.35 `Chat/ChatMessage.tsx`.
const styles = stylex.create({
  root: {
    display: "flex",
    alignItems: "flex-start",
    maxWidth: "100%",
    // On the article: a sibling's `:has(~ …)` makes WebKit check every earlier
    // sibling again on each insertion.
    "--_chat-avatar-offset": {
      default: "0px",
      ":has([data-chat-name])": spacingVars["--spacing-5"],
    },
  },
  rootGap: {
    gap: `var(--_chat-avatar-gap, ${spacingVars["--spacing-2"]})`,
  },
  rootAssistant: {
    flexDirection: "row",
    justifyContent: "flex-start",
  },
  rootUser: {
    flexDirection: "row-reverse",
    justifyContent: "flex-start",
  },
  rootSystem: {
    flexDirection: "row",
    justifyContent: "center",
  },
  avatarWrap: {
    display: { default: null, ":empty": "none" },
    flexShrink: 0,
    marginBlockStart: "var(--_chat-avatar-offset)",
  },
  contentColumn: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
  },
  contentColumnSystem: {
    maxWidth: "90%",
  },
  alignAssistant: {
    alignItems: "flex-start",
  },
  alignUser: {
    alignItems: "flex-end",
  },
  alignSystem: {
    alignItems: "center",
  },
  name: {
    display: { default: null, ":empty": "none" },
    fontSize: typeScaleVars["--text-supporting-size"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    color: colorVars["--color-text-secondary"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    marginBlockEnd: spacingVars["--spacing-1"],
  },
  metadata: {
    display: { default: null, ":empty": "none" },
  },
  childrenWrap: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    width: "100%",
    gap: `var(--_chat-content-gap, ${spacingVars["--spacing-1"]})`,
  },
});

const ROOT_SIDE = {
  assistant: styles.rootAssistant,
  user: styles.rootUser,
  system: styles.rootSystem,
} as const satisfies Record<ChatMessageSender, unknown>;

const CONTENT_SIDE = {
  assistant: styles.alignAssistant,
  user: styles.alignUser,
  system: styles.alignSystem,
} as const satisfies Record<ChatMessageSender, unknown>;

export interface ChatMessageProps<M, R = never> {
  /** Who sent it: the user's side is the line's end, a system message centers. */
  readonly sender: ChatMessageSender;
  /** Drawn beside the message, usually an `Avatar`; never for `system`. */
  readonly avatar?: View.Input<M, R> | undefined;
  /**
   * The sender's name above the content; never for `system`. When the first
   * content is a bubble, set the bubble's `name` instead, which lines up with
   * its text.
   */
  readonly name?: View.Input<M, R> | undefined;
  /**
   * Drawn below the content, usually `ChatMessageMetadata`; never for
   * `system`. When the last content is a bubble, set the bubble's `metadata`.
   */
  readonly metadata?: View.Input<M, R> | undefined;
  /**
   * The message's id, the same for its whole life. `ChatStreamScroll` reads it
   * to tell a new message and to scroll to one.
   */
  readonly messageId?: string | undefined;
  /** The list's by default, or `balanced` outside one. */
  readonly density?: ChatDensity | undefined;
  /** StyleX styles merged after the message's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const ChatMessageOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument draws the content.",
  },
} satisfies OmittedProps;

/**
 * One sender's message, with `children` drawn in its content column: bubbles,
 * tool calls or anything else. Returns the `<article>`'s builder; chain a
 * `key` and attributes on it, not children.
 */
export const ChatMessage = <M, R = never>(
  h: Html.H<M>,
  props: ChatMessageProps<M, R>,
  children: View.Input<M, R>,
): ElementOf<M, "article", R> => {
  const { sender, density } = props;
  const isSystem = sender === "system";
  const hasAvatar = !isSystem && isRenderable(props.avatar);
  const div = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "div"), styled);
  const name =
    !isSystem && typeof props.name === "string" ? props.name.trim() : "";
  return withStyleX(
    withThemeProps(elementOf(h, "article"), "chat-message", {
      sender,
      density,
    }),
    [
      density !== undefined && chatDensityStyles[density],
      sender === "user" ? chatSenderStyles.end : chatSenderStyles.start,
      styles.root,
      ROOT_SIDE[sender],
      hasAvatar && styles.rootGap,
      props.xstyle,
    ],
  )
    .attr(CHAT_MESSAGE_ID_ATTR, props.messageId)
    .attr("aria-label", name === "" ? `Message from ${sender}` : name)
    .children(
      hasAvatar && div(styles.avatarWrap).children(props.avatar),
      div([
        styles.contentColumn,
        isSystem && styles.contentColumnSystem,
        CONTENT_SIDE[sender],
      ]).children(
        !isSystem &&
          isRenderable(props.name) &&
          div(styles.name).children(props.name),
        div([styles.childrenWrap, CONTENT_SIDE[sender]]).children(children),
        !isSystem &&
          isRenderable(props.metadata) &&
          div(styles.metadata).children(props.metadata),
      ),
    );
};
