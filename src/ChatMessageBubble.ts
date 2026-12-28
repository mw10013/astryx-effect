// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChatMessageBubble`, ported from Astryx 0.7.35
 * `Chat/ChatMessageBubble.tsx`: a message's text on a fill, with an optional
 * name above and metadata below, both in line with the text. The styles are
 * copied, since Astryx keeps them private.
 *
 * The side its corners and text take, and its density, come from the
 * `ChatMessage` around it as custom properties, as `chatMessageLook.ts` says,
 * so it carries no `data-sender` or `data-density`: a theme that fills each
 * sender's bubble selects it in `.astryx-chat-message[data-sender]`.
 *
 * Astryx draws the name, the bubble and the metadata as a fragment. Here a
 * `display: contents` box holds them, and is the builder returned.
 */

import {
  colorVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  cssSize,
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type ChatMessageBubbleVariant = "filled" | "ghost";
export type ChatMessageBubbleGroup = "first" | "middle" | "last";

const PADDING_INLINE = `var(--_chat-bubble-padding-inline, ${spacingVars["--spacing-4"]})`;
const RADIUS = `var(--_chat-bubble-radius, ${radiusVars["--radius-chat"]})`;
const START_CORNER = `var(--_chat-start-corner, ${radiusVars["--radius-inner"]})`;
const END_CORNER = `var(--_chat-end-corner, ${RADIUS})`;

// Copied from Astryx 0.7.35 `Chat/ChatMessageBubble.tsx`, its density and
// sender styles read from the custom properties.
const styles = stylex.create({
  // Not Astryx's: holds the parts where Astryx has a fragment.
  fragment: {
    display: "contents",
  },
  content: {
    display: "flex",
    flexDirection: "column",
    maxWidth: "max(80%, 280px)",
    borderRadius: RADIUS,
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    overflowWrap: "break-word",
    wordBreak: "break-word",
    paddingBlock: `var(--_chat-bubble-padding-block, ${spacingVars["--spacing-3"]})`,
    paddingInline: PADDING_INLINE,
    color: colorVars["--color-text-primary"],
  },
  filled: {
    backgroundColor: colorVars["--color-neutral"],
  },
  ghost: {
    backgroundColor: "transparent",
    paddingBlock: 0,
  },
  slot: {
    paddingInline: PADDING_INLINE,
    textAlign: "var(--_chat-text-align, start)",
  },
  name: {
    height: spacingVars["--spacing-5"],
    display: "flex",
    alignItems: "center",
    marginBlockEnd: `calc(-1 * ${spacingVars["--spacing-1-5"]})`,
  },
  metadata: {
    marginBlockStart: `calc(-1 * ${spacingVars["--spacing-1-5"]})`,
  },
  sizing: (width: string) => ({
    width,
    maxWidth: "none",
  }),
});

const groupStyles = stylex.create({
  first: {
    borderEndStartRadius: START_CORNER,
    borderEndEndRadius: END_CORNER,
  },
  middle: {
    borderStartStartRadius: START_CORNER,
    borderStartEndRadius: END_CORNER,
    borderEndStartRadius: START_CORNER,
    borderEndEndRadius: END_CORNER,
  },
  last: {
    borderStartStartRadius: START_CORNER,
    borderStartEndRadius: END_CORNER,
  },
});

export interface ChatMessageBubbleProps<M, R = never> {
  /**
   * `filled` by default. `ghost` has no fill and no block padding, and keeps
   * its text in line with the bubbles around it.
   */
  readonly variant?: ChatMessageBubbleVariant | undefined;
  /** The sender's name, for a message's first bubble. */
  readonly name?: View.Input<M, R> | undefined;
  /** Usually `ChatMessageMetadata`, for a message's last bubble. */
  readonly metadata?: View.Input<M, R> | undefined;
  /** The place in a run of bubbles, which tightens the sender's side. */
  readonly group?: ChatMessageBubbleGroup | undefined;
  /**
   * Replaces the cap of 80% of the column, at least 280px. A number is
   * pixels. `100%` with `ghost` gives a card the whole column.
   */
  readonly width?: SizeValue | undefined;
  /** StyleX styles merged after the bubble's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const ChatMessageBubbleOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument draws the content.",
  },
} satisfies OmittedProps;

/**
 * A message's text on a fill, for a `ChatMessage`'s content. Returns the
 * builder of the box around the bubble, its name and its metadata, which draws
 * nothing itself: style the bubble with `xstyle`.
 */
export const ChatMessageBubble = <M, R = never>(
  h: Html.H<M>,
  props: ChatMessageBubbleProps<M, R>,
  children: View.Input<M, R>,
): ElementOf<M, "div", R> => {
  const variant = props.variant ?? "filled";
  const width = cssSize(props.width);
  const div = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "div"), styled);
  return div(styles.fragment).children(
    isRenderable(props.name) &&
      div([styles.slot, styles.name])
        .attr("data-chat-name", "")
        .children(props.name),
    withStyleX(
      withThemeProps(elementOf(h, "div"), "chat-message-bubble", { variant }),
      [
        styles.content,
        styles[variant],
        props.group !== undefined && groupStyles[props.group],
        width !== undefined && styles.sizing(width),
        props.xstyle,
      ],
    ).children(children),
    isRenderable(props.metadata) &&
      div([styles.slot, styles.metadata]).children(props.metadata),
  );
};
