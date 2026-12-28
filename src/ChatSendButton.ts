// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChatSendButton`, its look ported from Astryx 0.7.35
 * `Chat/ChatSendButton.tsx`: a round button that sends a message, or stops the
 * answer to it.
 *
 * `ChatComposer` draws one itself. An app that draws its own passes the `send`
 * and `stop` parts the composer hands to `sendButton` as `element`, or
 * `onPress` outside a composer.
 */

import { radiusVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import type { ButtonBehaviorProps } from "./Button.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  type ElementOf,
  type OmittedProps,
  withThemeProps,
} from "./internal.ts";

// Copied from Astryx 0.7.35 `Chat/ChatSendButton.tsx`.
const styles = stylex.create({
  root: {
    // On the button itself, so it stays round in a composer, whose radius for
    // its buttons is inherited.
    "--_button-radius": radiusVars["--radius-full"],
    borderRadius: "var(--_button-radius, var(--radius-full))",
    flexShrink: 0,
  },
});

export interface ChatSendButtonLookProps<M> {
  /** Whether it is the button that stops the answer. */
  readonly isStopShown?: boolean | undefined;
  readonly sendIcon?: View.Content<M> | undefined;
  readonly stopIcon?: View.Content<M> | undefined;
  /** `md` by default. */
  readonly size?: "sm" | "md" | undefined;
  /** StyleX styles merged after the button's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export type ChatSendButtonProps<M> = ChatSendButtonLookProps<M> &
  ButtonBehaviorProps<M>;

export const ChatSendButtonOmittedProps = {
  isDisabled: {
    rule: "kit-owns-it",
    reason: "`props.disabled`, or the composer's `send` part.",
  },
  onSend: {
    rule: "kit-owns-it",
    reason: "`onPress`, or the composer's `send` part.",
  },
  onStop: {
    rule: "kit-owns-it",
    reason: "`onPress`, or the composer's `stop` part.",
  },
} satisfies OmittedProps;

/** The send button, or the stop button. Returns the `<button>`'s builder. */
export const ChatSendButton = <M>(
  h: Html.H<M>,
  props: ChatSendButtonProps<M>,
): ElementOf<M, "button"> => {
  const { isStopShown = false, sendIcon, stopIcon, xstyle, ...button } = props;
  return withThemeProps(
    IconButton(h, {
      ...button,
      label: isStopShown ? "Stop" : "Send",
      variant: isStopShown ? "secondary" : "primary",
      icon: isStopShown
        ? (stopIcon ?? Icon(h, { icon: "stop", size: "sm" }))
        : (sendIcon ?? Icon(h, { icon: "arrowUp", size: "sm" })),
      xstyle: [styles.root, xstyle],
    }),
    "chat-send-button",
    {},
  );
};
