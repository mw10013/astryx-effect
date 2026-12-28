// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChatMessageMetadata`, ported from Astryx 0.7.35
 * `Chat/ChatMessageMetadata.tsx`: a message's time, footer and delivery status
 * on one line, which runs from the sender's side. The styles are copied, since
 * Astryx keeps them private.
 *
 * The status is an image named "Message sent" and so on. Astryx puts that name
 * on a plain `<span>`, where ARIA allows no name. The dots between the parts
 * are hidden from a screen reader.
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

import { type BuiltInIconName, Icon } from "./Icon.ts";
import {
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type ChatMessageStatus =
  | "sending"
  | "sent"
  | "delivered"
  | "read"
  | "error";

// Copied from Astryx 0.7.35 `Chat/ChatMessageMetadata.tsx`, with its English.
const STATUS: Readonly<
  Record<
    ChatMessageStatus,
    { readonly icon: BuiltInIconName; readonly label: string }
  >
> = {
  sending: { icon: "clock", label: "Sending" },
  sent: { icon: "check", label: "Sent" },
  delivered: { icon: "checkDouble", label: "Delivered" },
  read: { icon: "checkDouble", label: "Read" },
  error: { icon: "error", label: "Failed" },
};

// Copied from Astryx 0.7.35 `Chat/ChatMessageMetadata.tsx`.
const pulse = stylex.keyframes({
  "0%, 100%": { opacity: 1 },
  "50%": { opacity: 0.5 },
});

// Copied from Astryx 0.7.35 `Chat/ChatMessageMetadata.tsx`.
const styles = stylex.create({
  meta: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    marginBlockStart: spacingVars["--spacing-1"],
    fontSize: typeScaleVars["--text-supporting-size"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    flexDirection: "var(--_chat-metadata-direction, row)",
  },
  status: {
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
  },
  error: {
    color: colorVars["--color-text-error"],
  },
  sending: {
    animationName: {
      default: pulse,
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    animationDuration: "1.5s",
    animationTimingFunction: "ease-in-out",
    animationIterationCount: "infinite",
  },
});

export interface ChatMessageMetadataProps<M, R = never> {
  /** When it was sent: text, or a `Timestamp`. */
  readonly timestamp?: View.Input<M, R> | undefined;
  /** Anything else about the message, such as its model or a reply button. */
  readonly footer?: View.Input<M, R> | undefined;
  /** How far the message got, as an icon and a word. */
  readonly status?: ChatMessageStatus | undefined;
  /** StyleX styles merged after the row's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const ChatMessageMetadataOmittedProps = {} satisfies OmittedProps;

/** A message's time, footer and status; `null` when it has none of them. */
export const ChatMessageMetadata = <M, R = never>(
  h: Html.H<M>,
  props: ChatMessageMetadataProps<M, R>,
): ElementOf<M, "div", R> | null => {
  const { timestamp, footer, status } = props;
  const hasTimestamp = isRenderable(timestamp);
  const hasFooter = isRenderable(footer);
  if (!hasTimestamp && !hasFooter && status === undefined) return null;
  const dot = () => h.span.attr("aria-hidden", "true").children("·");
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "chat-message-metadata", {}),
    [styles.meta, props.xstyle],
  ).children(
    hasTimestamp && h.span.children(timestamp),
    hasTimestamp && (hasFooter || status !== undefined) && dot(),
    hasFooter && footer,
    hasFooter && status !== undefined && dot(),
    status !== undefined &&
      withStyleX(elementOf(h, "span"), [
        styles.status,
        status === "error" && styles.error,
        status === "sending" && styles.sending,
      ])
        .attrs({
          role: "img",
          title: STATUS[status].label,
          "aria-label": `Message ${STATUS[status].label.toLowerCase()}`,
        })
        .children(
          Icon(h, { icon: STATUS[status].icon, size: "xsm" }),
          h.span.children(STATUS[status].label),
        ),
  );
};
