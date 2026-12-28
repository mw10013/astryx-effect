// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * What `Markdown` does while its source streams in, after Astryx 0.7.35
 * `hooks/useStreamingText.ts`, `Markdown/streaming.ts` and
 * `trimStreamingArtifacts` of `Markdown/parser.ts`: a steady reveal of a
 * bursty source, the source's unfinished tail closed or held back, and the
 * newest words split into spans that fade in.
 */

import { durationVars, easeVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { elementOf, withStyleX } from "./internal.ts";
import { LOCALE } from "./locale.ts";

// Copied from Astryx 0.7.35 `Markdown/Markdown.tsx`.
const styles = stylex.create({
  fadeIn: {
    opacity: 1,
    transitionProperty: "opacity",
    transitionDuration: {
      default: durationVars["--duration-medium"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    "@starting-style": {
      opacity: 0,
    },
  },
});

const FENCE = /^ {0,3}(?<marker>`{3,}|~{3,})(?<info>.*)$/u;

const endsInFence = (lines: readonly string[]): boolean => {
  let open: string | undefined;
  for (const line of lines) {
    const { marker, info } = FENCE.exec(line)?.groups ?? {};
    if (marker === undefined) continue;
    if (open === undefined) open = marker;
    else if (marker.startsWith(open) && info?.trim() === "") open = undefined;
  }
  return open !== undefined;
};

/** A last line that is only markers, which could still become several blocks. */
const BARE_MARKER = /^[\s>]*(?:[-=*_+#`~]+|\d+[.)]?)\s*$/u;
const UNFINISHED_LINK = /^\[[^\]]*(?:\](?:\([^)]*)?)?$/u;
const LIST_MARKER = /^[\s>]*(?:[-*+]|\d+[.)])\s+/u;

const withoutUnfinishedLink = (line: string): string => {
  const bracket = line.lastIndexOf("[");
  if (bracket === -1 || !UNFINISHED_LINK.test(line.slice(bracket))) return line;
  return line.slice(0, line[bracket - 1] === "!" ? bracket - 1 : bracket);
};

/** The runs of `*`, `~~` and backticks that `line` opens and does not close. */
const openMarks = (line: string, from: number) => {
  const open: { readonly mark: string; readonly end: number }[] = [];
  const marks = /\\.|`+|\*{1,3}|~~/gu;
  marks.lastIndex = from;
  for (let match = marks.exec(line); match; match = marks.exec(line)) {
    const [mark] = match;
    if (mark.startsWith("\\")) continue;
    const end = match.index + mark.length;
    if (mark.startsWith("`")) {
      const close = line.indexOf(mark, end);
      if (close === -1) {
        open.push({ mark, end });
        break;
      }
      marks.lastIndex = close + mark.length;
      continue;
    }
    const opener = open.findLastIndex((other) => other.mark === mark);
    if (opener !== -1 && /\S/u.test(line[match.index - 1] ?? " "))
      open.splice(opener);
    else if (/\S|^$/u.test(line[end] ?? "")) open.push({ mark, end });
  }
  return open;
};

const withMarksClosed = (line: string): string => {
  let closed = line;
  const from = LIST_MARKER.exec(line)?.[0].length ?? 0;
  for (const { mark, end } of openMarks(line, from).toReversed()) {
    const content = closed.slice(end);
    const text = content.trimEnd();
    closed =
      text === ""
        ? closed.slice(0, end - mark.length)
        : `${closed.slice(0, end)}${text}${mark}${content.slice(text.length)}`;
  }
  return closed;
};

/**
 * `source` with the syntax its last line leaves unfinished held back (a link,
 * a line of markers) or closed (emphasis, strikethrough, code), so neither
 * shows as text for a moment. Code in an open fence is left alone.
 */
export const closeUnfinished = (source: string): string => {
  const start = source.lastIndexOf("\n") + 1;
  const line = source.slice(start);
  const before = source.slice(0, start);
  if (endsInFence(before.split("\n")))
    return /^\s*(?:`{1,2}|~{1,2})$/u.test(line) ? before : source;
  if (FENCE.test(line)) return source;
  if (BARE_MARKER.test(line)) return before;
  return before + withMarksClosed(withoutUnfinishedLink(line));
};

const graphemes = new Intl.Segmenter(LOCALE, { granularity: "grapheme" });

/** The first `length` UTF-16 units of `text`, less a character it would cut. */
export const wholeCharacters = (text: string, length: number): string =>
  length >= text.length
    ? text
    : text.slice(0, graphemes.segment(text).containing(length)?.index ?? 0);

// The reveal of Astryx's `natural` speed: 10 characters a 60 Hz frame.
const CHARACTERS_PER_MS = 0.6;
// A tab that comes back from the background sends one long frame.
const MAX_FRAME_MS = 100;

const RevealMessage = UiSchema.TaggedEnum({
  PassedFrame: { delta: Schema.Number },
  ChangedReducedMotion: { isReduced: Schema.Boolean },
  ReplacedSource: { length: Schema.Number },
});

/**
 * Hands its `view` the part of `source` to draw: all of it, or, while it
 * streams, a prefix that grows steadily. An emptied source starts over.
 */
export const RevealedSource = Html.component({
  name: "AstryxMarkdownReveal",
  props: Schema.Struct({ source: Schema.String, isStreaming: Schema.Boolean }),
  model: Schema.Struct({ length: Schema.Number, isReduced: Schema.Boolean }),
  message: RevealMessage,
  restore: false,
}).make({
  init: ({ props }) => ({
    length: props.isStreaming ? 0 : props.source.length,
    isReduced: false,
  }),
  onPropsChange: ({ source, isStreaming }) =>
    isStreaming && source !== ""
      ? undefined
      : RevealMessage.ReplacedSource({ length: source.length }),
  update: {
    PassedFrame: ($, { delta }) =>
      $.evolve({
        length: Math.min(
          $.model.length + Math.min(delta, MAX_FRAME_MS) * CHARACTERS_PER_MS,
          $.props.source.length,
        ),
      }),
    ChangedReducedMotion: ($, { isReduced }) => $.evolve({ isReduced }),
    ReplacedSource: ($, { length }) => $.evolve({ length }),
  },
  subscriptions: ({ model, props }) => [
    HtmlSubscription.onMediaQuery(
      "(prefers-reduced-motion: reduce)",
      (isReduced) => RevealMessage.ChangedReducedMotion({ isReduced }),
    ),
    props.isStreaming &&
      !model.isReduced &&
      model.length < props.source.length &&
      HtmlSubscription.onAnimationFrame((delta) =>
        RevealMessage.PassedFrame({ delta }),
      ),
  ],
  parts: (p, { length, isReduced }) => ({
    source:
      p.props.isStreaming && !isReduced
        ? wholeCharacters(p.props.source, Math.floor(length))
        : p.props.source,
  }),
});

/** What a fade takes to finish at the reveal's speed, in characters. */
const FADING_CHARACTERS = 300;

/**
 * `text`, which starts `offset` characters into a document of `total`, with
 * each of the document's newest words in a span that fades in when it is
 * added. The spans are keyed by their offset, so a word fades once.
 */
export const fadeNewWords = <M>(
  h: Html.H<M>,
  text: string,
  offset: number,
  total: number,
): View.Content<M> | string => {
  const settledEnd = total - FADING_CHARACTERS - offset;
  if (settledEnd >= text.length) return text;
  const words = [...text.matchAll(/\S+\s*|\s+/gu)];
  const firstNew = words.findIndex(({ index }) => index >= settledEnd);
  if (firstNew === -1) return text;
  return h.span.children(
    text.slice(0, words[firstNew]?.index),
    words.slice(firstNew).map(({ 0: word, index }) =>
      withStyleX(elementOf(h, "span"), styles.fadeIn)
        .key(String(offset + index))
        .children(word),
    ),
  );
};
