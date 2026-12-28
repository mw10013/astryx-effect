// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * What a `ChatMessageList` and a `ChatMessage` hand down to the parts drawn in
 * them. Astryx passes the density and the sender through React context; here
 * each root sets custom properties, and a part reads the nearest ones, so a
 * message's own density beats its list's. A part drawn outside a message falls
 * back to the assistant's side at `balanced`, as Astryx's does.
 */

import {
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

export type ChatMessageSender = "user" | "assistant" | "system";
export type ChatDensity = "compact" | "balanced" | "spacious";

// The values are Astryx 0.7.35's, from `Chat/ChatMessage.tsx` and
// `Chat/ChatMessageBubble.tsx`.
export const chatDensityStyles = stylex.create({
  compact: {
    "--_chat-avatar-gap": spacingVars["--spacing-1-5"],
    "--_chat-content-gap": spacingVars["--spacing-0-5"],
    "--_chat-bubble-padding-block": spacingVars["--spacing-3"],
    "--_chat-bubble-padding-inline": spacingVars["--spacing-4"],
    "--_chat-bubble-radius": radiusVars["--radius-container"],
  },
  balanced: {
    "--_chat-avatar-gap": spacingVars["--spacing-2"],
    "--_chat-content-gap": spacingVars["--spacing-1"],
    "--_chat-bubble-padding-block": spacingVars["--spacing-3"],
    "--_chat-bubble-padding-inline": spacingVars["--spacing-4"],
    "--_chat-bubble-radius": radiusVars["--radius-chat"],
  },
  spacious: {
    "--_chat-avatar-gap": spacingVars["--spacing-3"],
    "--_chat-content-gap": spacingVars["--spacing-1-5"],
    "--_chat-bubble-padding-block": spacingVars["--spacing-4"],
    "--_chat-bubble-padding-inline": spacingVars["--spacing-5"],
    "--_chat-bubble-radius": radiusVars["--radius-chat"],
  },
});

const BUBBLE_RADIUS = `var(--_chat-bubble-radius, ${radiusVars["--radius-chat"]})`;

/** Grouped bubbles tighten the corners on their sender's side. */
export const chatSenderStyles = stylex.create({
  start: {
    "--_chat-text-align": "start",
    "--_chat-metadata-direction": "row",
    "--_chat-start-corner": radiusVars["--radius-inner"],
    "--_chat-end-corner": BUBBLE_RADIUS,
  },
  end: {
    "--_chat-text-align": "end",
    "--_chat-metadata-direction": "row-reverse",
    "--_chat-start-corner": BUBBLE_RADIUS,
    "--_chat-end-corner": radiusVars["--radius-inner"],
  },
});
