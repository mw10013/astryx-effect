// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChatSystemMessage`, ported from Astryx 0.7.35
 * `Chat/ChatSystemMessage.tsx`: a centered line in a conversation that no one
 * sent, such as a date or "Ana joined". The styles are copied, since Astryx
 * keeps them private. It has no live role of its own: the `ChatMessageList`
 * around it announces it.
 */

import {
  colorVars,
  fontWeightVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { CHAT_MESSAGE_ID_ATTR } from "./chatScroller.ts";
import { Divider } from "./Divider.ts";
import {
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type ChatSystemMessageVariant = "default" | "divider";

// Copied from Astryx 0.7.35 `Chat/ChatSystemMessage.tsx`.
const styles = stylex.create({
  default: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-1"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-secondary"],
    textAlign: "center",
  },
  divider: {
    width: "100%",
  },
  icon: {
    display: "inline-flex",
    alignItems: "center",
    flexShrink: 0,
  },
  content: {
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1-5"],
  },
});

export interface ChatSystemMessageProps<M> {
  /** `default` by default; `divider` puts the text on a line, as for a date. */
  readonly variant?: ChatSystemMessageVariant | undefined;
  /** Drawn before the text; the `divider` variant draws none. */
  readonly icon?: View.Input<M> | undefined;
  /**
   * The message's id, the same for its whole life. `ChatStreamScroll` reads it
   * to tell a new message and to scroll to one.
   */
  readonly messageId?: string | undefined;
  /** StyleX styles merged after the message's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const ChatSystemMessageOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument draws the text.",
  },
} satisfies OmittedProps;

/**
 * A line in the conversation that no one sent, with `children` as its text.
 * Returns the root's builder; chain a `key` and attributes on it, not
 * children.
 */
export const ChatSystemMessage = <M>(
  h: Html.H<M>,
  props: ChatSystemMessageProps<M>,
  children: View.Content<M> | string,
): ElementOf<M, "div"> => {
  const variant = props.variant ?? "default";
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "chat-system-message", { variant }),
    [styles[variant], props.xstyle],
  )
    .attr(CHAT_MESSAGE_ID_ATTR, props.messageId)
    .children(
      variant === "divider"
        ? Divider(h, { label: children })
        : withStyleX(elementOf(h, "span"), styles.content).children(
            isRenderable(props.icon) &&
              withStyleX(elementOf(h, "span"), styles.icon).children(
                props.icon,
              ),
            children,
          ),
    );
};
