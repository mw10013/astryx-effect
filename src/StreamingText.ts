// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `useStreamingText`, after Astryx 0.7.35
 * `hooks/useStreamingText.ts`, as a headless component: text that arrives in
 * bursts is revealed at a steady pace, never cutting a character in two. It
 * draws nothing itself. `Markdown` with `isStreaming` already does this.
 *
 * The pace is in characters a millisecond, the same at any refresh rate, where
 * Astryx reveals a count a frame, 10 for `natural`. Its `fast` is slower than its `natural` on a
 * 60 Hz screen; here it is twice as fast.
 *
 * Text revealed inside a `ChatMessageList` needs that list's `isStreaming`, or
 * a screen reader reads each piece of it.
 */

import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as UiSchema from "effect/ui/UiSchema";

import { LOCALE } from "./locale.ts";

const graphemes = new Intl.Segmenter(LOCALE, { granularity: "grapheme" });

export const wholeCharacters = (text: string, length: number): string =>
  length >= text.length
    ? text
    : text.slice(0, graphemes.segment(text).containing(length)?.index ?? 0);

const CHARACTERS_PER_MS = {
  natural: (10 * 60) / 1000,
  fast: (20 * 60) / 1000,
  instant: Infinity,
};
// A tab that comes back from the background sends one long frame.
const MAX_FRAME_MS = 100;

export type StreamingTextSpeed = keyof typeof CHARACTERS_PER_MS;

const StreamingTextMessage = UiSchema.TaggedEnum({
  PassedFrame: { delta: Schema.Number },
  ChangedReducedMotion: { isReduced: Schema.Boolean },
  ReplacedText: { length: Schema.Number },
});

/**
 * Hands `view` the `text` revealed so far. While `isStreaming`, it grows to the
 * `text` prop at `speed`, `natural` by default; an emptied `text` starts over.
 * Once `isStreaming` is off, at `instant`, and under reduced motion, it is the
 * whole `text`.
 */
export const StreamingText = Html.component({
  name: "AstryxStreamingText",
  props: Schema.Struct({
    text: Schema.String,
    isStreaming: Schema.Boolean,
    speed: Schema.optional(Schema.Literals(["natural", "fast", "instant"])),
  }),
  model: Schema.Struct({
    length: Schema.Number,
    /** Null until the media query answers, or a frame passes without it. */
    isReduced: Schema.NullOr(Schema.Boolean),
  }),
  message: StreamingTextMessage,
  restore: false,
}).make({
  init: ({ props }) => ({
    length: props.isStreaming ? 0 : props.text.length,
    isReduced: null,
  }),
  onPropsChange: ({ text, isStreaming }) =>
    isStreaming && text !== ""
      ? undefined
      : StreamingTextMessage.ReplacedText({ length: text.length }),
  update: {
    PassedFrame: ($, { delta }) =>
      $.model.isReduced === null
        ? $.evolve({ isReduced: false })
        : $.evolve({
            length: Math.min(
              $.model.length +
                Math.min(delta, MAX_FRAME_MS) *
                  CHARACTERS_PER_MS[$.props.speed ?? "natural"],
              $.props.text.length,
            ),
          }),
    ChangedReducedMotion: ($, { isReduced }) => $.evolve({ isReduced }),
    ReplacedText: ($, { length }) => $.evolve({ length }),
  },
  subscriptions: ({ model, props }) => [
    HtmlSubscription.onMediaQuery(
      "(prefers-reduced-motion: reduce)",
      (isReduced) => StreamingTextMessage.ChangedReducedMotion({ isReduced }),
    ),
    props.isStreaming &&
      props.speed !== "instant" &&
      !model.isReduced &&
      model.length < props.text.length &&
      HtmlSubscription.onAnimationFrame((delta) =>
        StreamingTextMessage.PassedFrame({ delta }),
      ),
  ],
  parts: (p, { length, isReduced }) => ({
    text:
      p.props.isStreaming && p.props.speed !== "instant" && !isReduced
        ? wholeCharacters(p.props.text, Math.floor(length))
        : p.props.text,
  }),
});
