// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * How the labels of a top or bottom category axis fit, from
 * `@astryxdesign/charts` 0.7.35-canary.gdc97b22 `categoryLabelFit.ts`,
 * `internal/textFit.ts` and `internal/wordSegments.ts`. The labels take the
 * first form that fits them all: one line, wrapped lines, shortened lines that
 * keep enough characters, rotated labels, then thinned vertical ones. Text
 * widths are estimates, so a layout gives the same plan from the same props.
 *
 * Left out: the side axes' plan, since this chart has no category y axis, and
 * the fallbacks for a browser without `Intl.Segmenter`.
 */

import { LOCALE } from "./locale.ts";

export interface LabelMetrics {
  readonly fontSize: number;
  readonly lineHeight: number;
}

/** Supporting type on a wide screen, until the browser reports the theme's. */
export const DEFAULT_LABEL_METRICS: LabelMetrics = {
  fontSize: 12,
  lineHeight: 20,
};

/** The room between the plot's edge and its labels, in pixels. */
export const AXIS_LABEL_GAP = 8;

export interface CategoryLabelPlan {
  /** Each label drawn: its index in the input and its lines, if any fit. */
  readonly labels: readonly {
    readonly index: number;
    readonly lines: readonly string[];
  }[];
  /** How far the labels turn, in degrees; 0 for horizontal ones. */
  readonly angle: number;
  /** The inset the labels need across their edge. */
  readonly room: number;
}

export interface CategoryLabelOptions {
  /** Each category's text, and its tick's offset along the edge. */
  readonly labels: readonly {
    readonly text: string;
    readonly offset: number;
  }[];
  /** The plot's extent along the edge, and the insets on either side of it. */
  readonly length: number;
  readonly insetStart: number;
  readonly insetEnd: number;
  /** The most inset the labels may take across their edge. */
  readonly roomCap: number;
  readonly maxLines: number;
  readonly maxTicks: number | undefined;
  readonly metrics: LabelMetrics;
}

const MINIMUM_KEEP = 4;
const NEIGHBOR_GAP = 8;
const EDGE_GAP = 2;
const FIRST_ANGLE = 45;
const ELLIPSIS = "…";

const graphemes = new Intl.Segmenter(LOCALE, { granularity: "grapheme" });
const words = new Intl.Segmenter(LOCALE, { granularity: "word" });

const segments = (segmenter: Intl.Segmenter, text: string) =>
  Array.from(segmenter.segment(text), ({ segment }) => segment);

const EMOJI_EM = 1.25;
const OTHER_EM = 1;
/** A character's width in em by its class, wide of what Chrome draws. */
const WIDTHS: readonly (readonly [RegExp, number])[] = [
  [/^\s$/u, 0.25],
  [/^[\u{2600}-\u{27BF}\u{1F000}-\u{10FFFF}]/u, EMOJI_EM],
  [/^[—–→…]$/u, 1.1],
  [/^[iljI.,:;'!|frt()[\]{}/\\"`-]$/u, 0.4],
  [/^[mwMW@%]$/u, 0.95],
  [
    /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303F\uFF00-\uFFEF]/u,
    1,
  ],
  [/^[\p{Script=Arabic}\p{Script=Hebrew}]/u, 0.75],
  [
    /^[\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Thai}]/u,
    0.7,
  ],
  [/^\p{Lu}/u, 0.78],
  [/^[\p{Ll}\p{Lo}\p{Lm}\p{Lt}\p{Nd}\p{M}]/u, 0.62],
  [/^[\p{P}\p{S}]/u, 0.85],
];

const characterEm = (character: string) =>
  WIDTHS.find(([pattern]) => pattern.test(character))?.[1] ?? OTHER_EM;

const textWidth = (text: string, fontSize: number) =>
  segments(graphemes, text).reduce((em, unit) => em + characterEm(unit), 0) *
  fontSize;

/** The leading characters of `text` that fit `length` with an ellipsis, if any. */
const shorten = (text: string, length: number, fontSize: number) => {
  if (textWidth(text, fontSize) <= length) return text;
  let kept = "";
  let width = characterEm(ELLIPSIS) * fontSize;
  for (const unit of segments(graphemes, text)) {
    width += characterEm(unit) * fontSize;
    if (width > length) break;
    kept += unit;
  }
  kept = kept.trimEnd();
  return kept === "" ? undefined : `${kept}${ELLIPSIS}`;
};

const UNSPACED =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\u3000-\u303F\uFF00-\uFFEF]/u;

/**
 * The pieces of `text` a wrapped line may end after: its words between spaces,
 * and in a script written without spaces, such as Japanese, each word.
 */
const breakUnits = (text: string) =>
  text
    .split(/\s+/u)
    .filter((run) => run !== "")
    .flatMap((run, i) => {
      const pieces: string[] = [];
      for (const piece of UNSPACED.test(run) ? segments(words, run) : [run]) {
        const before = pieces.at(-1);
        if (before === undefined || UNSPACED.test(before + piece))
          pieces.push(piece);
        else pieces[pieces.length - 1] = before + piece;
      }
      return pieces.map((piece, k) => ({
        text: piece,
        spaceBefore: i > 0 && k === 0,
      }));
    });

interface FittedLines {
  readonly lines: readonly string[];
  readonly isShortened: boolean;
}

/**
 * Wraps `text` into at most `maxLines` lines of at most `width`. A word wider
 * than a line, or text past the last line, ends the last line in an ellipsis.
 */
const fitLines = (
  text: string,
  width: number,
  maxLines: number,
  fontSize: number,
): FittedLines => {
  const lines: string[] = [];
  let line = "";
  for (const unit of breakUnits(text)) {
    const joined =
      line === ""
        ? unit.text
        : line + (unit.spaceBefore ? " " : "") + unit.text;
    let rest = joined;
    if (
      line !== "" &&
      textWidth(joined, fontSize) > width &&
      lines.length < maxLines - 1
    ) {
      lines.push(line);
      rest = unit.text;
    }
    if (textWidth(rest, fontSize) > width) {
      const cut = shorten(rest, width, fontSize);
      return {
        lines: cut === undefined ? lines : [...lines, cut],
        isShortened: true,
      };
    }
    line = rest;
  }
  return { lines: line === "" ? lines : [...lines, line], isShortened: false };
};

/** The font's ascent and descent, which can take more than one em. */
const lineBoxOf = (fontSize: number) => fontSize * (4 / 3);

/**
 * Keeps at most `cap` ticks: every `step`-th from the first, then the last,
 * which replaces the kept tick before it when that one sits closer than a
 * step.
 */
export const thinTicks = <T>(
  ticks: readonly T[],
  cap: number,
): readonly T[] => {
  if (ticks.length <= cap) return ticks;
  if (cap < 2) return ticks.slice(0, Math.max(0, cap));
  const step = Math.ceil(ticks.length / cap);
  const last = ticks.length - 1;
  return ticks.filter(
    (_, i) => i === last || (i % step === 0 && last - i >= step),
  );
};

type Indexed = CategoryLabelOptions["labels"][number] & {
  readonly index: number;
};

const spacingOf = (kept: readonly Indexed[]) =>
  Math.min(
    ...kept.slice(1).map(({ offset }, i) => offset - (kept[i]?.offset ?? 0)),
  );

/** The labels thinned until they sit `spacing` apart, or the first alone. */
const thinToSpacing = (labels: readonly Indexed[], spacing: number) => {
  const step = spacingOf(labels);
  for (let cap = labels.length - 1; cap >= 2; cap -= 1)
    if (Math.ceil(labels.length / cap) * step >= spacing)
      return thinTicks(labels, cap);
  return labels.slice(0, 1);
};

/** Horizontal labels; `undefined` when one keeps too little of its text. */
const planFlat = (
  kept: readonly Indexed[],
  options: CategoryLabelOptions,
  canShorten: boolean,
): CategoryLabelPlan | undefined => {
  const { length, insetStart, insetEnd, roomCap } = options;
  const { fontSize, lineHeight } = options.metrics;
  const oneLine = AXIS_LABEL_GAP + lineBoxOf(fontSize);
  const maxLines = Math.min(
    options.maxLines,
    1 + Math.floor((roomCap - oneLine) / lineHeight),
  );
  if (maxLines < 1) return undefined;
  const labels = kept.map(({ index, text, offset }, k) => {
    const before = kept[k - 1]?.offset ?? Number.NEGATIVE_INFINITY;
    const after = kept[k + 1]?.offset ?? Number.POSITIVE_INFINITY;
    const slot = Math.min(
      offset - before - NEIGHBOR_GAP,
      after - offset - NEIGHBOR_GAP,
      2 * (offset + insetStart - EDGE_GAP),
      2 * (length - offset + insetEnd - EDGE_GAP),
    );
    return { index, text, ...fitLines(text, slot, maxLines, fontSize) };
  });
  const isReadable = labels.every(({ text, lines, isShortened }) => {
    if (!isShortened) return true;
    const count = segments(graphemes, lines.join("")).length - 1;
    return (
      canShorten &&
      count >= Math.min(MINIMUM_KEEP, segments(graphemes, text).length)
    );
  });
  if (!isReadable) return undefined;
  const most = Math.max(1, ...labels.map(({ lines }) => lines.length));
  return { labels, angle: 0, room: oneLine + (most - 1) * lineHeight };
};

/** Labels turned by `angle`, each on one line cut to the room it has. */
const planRotated = (
  kept: readonly Indexed[],
  options: CategoryLabelOptions,
  angle: number,
): CategoryLabelPlan => {
  const { fontSize } = options.metrics;
  const sin = Math.sin((angle * Math.PI) / 180);
  const cos = angle === 90 ? 0 : Math.cos((angle * Math.PI) / 180);
  const halfLine = lineBoxOf(fontSize) / 2;
  const across = AXIS_LABEL_GAP + halfLine * cos + EDGE_GAP * 2;
  const labels = kept.map(({ index, text, offset }) => {
    // A turned label ends at its tick and reaches toward the axis' start.
    const reach = offset + options.insetStart - EDGE_GAP - halfLine * sin;
    const line = shorten(
      text,
      Math.min(
        (options.roomCap - across) / sin,
        cos === 0 ? Number.POSITIVE_INFINITY : reach / cos,
      ),
      fontSize,
    );
    return { index, lines: line === undefined || line === "" ? [] : [line] };
  });
  const widest = Math.max(
    0,
    ...labels.flatMap(({ lines }) =>
      lines.map((line) => textWidth(line, fontSize)),
    ),
  );
  return { labels, angle, room: widest === 0 ? 0 : across + widest * sin };
};

/** The angle at which labels `spacing` apart keep a line between them. */
const rotationFor = (spacing: number, lineBox: number) =>
  spacing < lineBox
    ? 90
    : Math.max(FIRST_ANGLE, (Math.asin(lineBox / spacing) * 180) / Math.PI);

/** Which labels a top or bottom category axis draws, how, and in what room. */
export const planCategoryLabels = (
  options: CategoryLabelOptions,
): CategoryLabelPlan => {
  const { maxTicks } = options;
  const all = options.labels.map((label, index) => ({ ...label, index }));
  const kept =
    maxTicks === undefined || maxTicks === 0 ? all : thinTicks(all, maxTicks);
  const flat = planFlat(kept, options, false) ?? planFlat(kept, options, true);
  if (flat !== undefined) return flat;
  const lineBox = lineBoxOf(options.metrics.fontSize);
  const spacing = spacingOf(kept);
  return maxTicks === undefined && spacing < lineBox
    ? planRotated(thinToSpacing(all, lineBox), options, 90)
    : planRotated(kept, options, rotationFor(spacing, lineBox));
};
