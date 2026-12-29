/**
 * What a person has typed into a chat composer and not sent: text with tokens
 * in it. An app holds one per conversation and changes it with the functions
 * here.
 *
 * A place in a draft is an offset that counts one per UTF-16 unit of text and
 * one per token.
 */

import * as Schema from "effect/Schema";

import { ChatToken } from "./chatToken.ts";

const DraftText = Schema.TaggedStruct("Text", { text: Schema.String });

const DraftToken = Schema.TaggedStruct("Token", {
  token: ChatToken,
  /** Whether it stands for a long paste, which can go back to plain text. */
  isPastedText: Schema.optional(Schema.Boolean),
});

export const ChatDraftSegment = Schema.Union([DraftText, DraftToken]);
export type ChatDraftSegment = typeof ChatDraftSegment.Type;

export const ChatDraft = Schema.Struct({
  segments: Schema.Array(ChatDraftSegment),
});
export type ChatDraft = typeof ChatDraft.Type;

export const ChatDraftRange = Schema.Struct({
  start: Schema.Number,
  end: Schema.Number,
});
export type ChatDraftRange = typeof ChatDraftRange.Type;

export const emptyDraft: ChatDraft = { segments: [] };

/**
 * A draft of `segments`, with neighboring texts joined and empty ones dropped.
 * A token whose `id` came before gets a new one.
 */
export const fromSegments = (
  segments: readonly ChatDraftSegment[],
): ChatDraft => {
  const joined: ChatDraftSegment[] = [];
  const ids = new Set<string>();
  for (const segment of segments) {
    const last = joined.at(-1);
    if (segment._tag === "Token") {
      const { token } = segment;
      const id = ids.has(token.id) ? freshId(token.id, ids) : token.id;
      ids.add(id);
      joined.push(
        id === token.id ? segment : { ...segment, token: { ...token, id } },
      );
    } else if (segment.text === "") continue;
    else if (last?._tag === "Text")
      joined[joined.length - 1] = textSegment(last.text + segment.text);
    else joined.push(segment);
  }
  return joined.length === 0 ? emptyDraft : { segments: joined };
};

export const textSegment = (text: string): ChatDraftSegment => ({
  _tag: "Text",
  text,
});

export const tokenSegment = (token: ChatToken): ChatDraftSegment => ({
  _tag: "Token",
  token,
});

export const fromText = (text: string): ChatDraft =>
  fromSegments([textSegment(text)]);

/** The draft as text, with each token's `value` in its place. */
export const serialize = (draft: ChatDraft): string =>
  draft.segments
    .map((segment) =>
      segment._tag === "Text" ? segment.text : segment.token.value,
    )
    .join("");

/** Whether there is nothing to send: no token, and no text but spaces. */
export const isEmpty = (draft: ChatDraft): boolean =>
  draft.segments.every(
    (segment) => segment._tag === "Text" && segment.text.trim() === "",
  );

export const tokensOf = (draft: ChatDraft): readonly ChatToken[] =>
  draft.segments.flatMap((segment) =>
    segment._tag === "Token" ? [segment.token] : [],
  );

const segmentLength = (segment: ChatDraftSegment) =>
  segment._tag === "Text" ? segment.text.length : 1;

export const draftLength = (draft: ChatDraft): number =>
  draft.segments.reduce((sum, segment) => sum + segmentLength(segment), 0);

export const sliceDraft = (
  draft: ChatDraft,
  { start, end }: ChatDraftRange,
): ChatDraft => {
  let at = 0;
  return fromSegments(
    draft.segments.flatMap((segment): readonly ChatDraftSegment[] => {
      const from = at;
      at += segmentLength(segment);
      if (segment._tag === "Token")
        return from >= start && from < end ? [segment] : [];
      return [
        textSegment(
          segment.text.slice(
            Math.max(0, start - from),
            Math.max(0, end - from),
          ),
        ),
      ];
    }),
  );
};

export const replaceRange = (
  draft: ChatDraft,
  { start, end }: ChatDraftRange,
  insertion: ChatDraft,
): ChatDraft =>
  fromSegments([
    ...sliceDraft(draft, { start: 0, end: start }).segments,
    ...insertion.segments,
    ...sliceDraft(draft, { start: end, end: Number.POSITIVE_INFINITY })
      .segments,
  ]);

export const append = (draft: ChatDraft, insertion: ChatDraft): ChatDraft =>
  fromSegments([...draft.segments, ...insertion.segments]);

/** The draft with a token's `value` as plain text in the token's place. */
export const expandToken = (draft: ChatDraft, id: string): ChatDraft =>
  fromSegments(
    draft.segments.map((segment) =>
      segment._tag === "Token" && segment.token.id === id
        ? textSegment(segment.token.value)
        : segment,
    ),
  );

/** Where the token starts, or `undefined` when the draft does not hold it. */
export const tokenOffset = (
  draft: ChatDraft,
  id: string,
): number | undefined => {
  let at = 0;
  for (const segment of draft.segments) {
    if (segment._tag === "Token" && segment.token.id === id) return at;
    at += segmentLength(segment);
  }
  return undefined;
};

/** The text that ends at `offset`, back to the start or the nearest token. */
export const textBefore = (draft: ChatDraft, offset: number): string => {
  const last = sliceDraft(draft, { start: 0, end: offset }).segments.at(-1);
  return last?._tag === "Text" ? last.text : "";
};

const isSameToken = Schema.toEquivalence(DraftToken);

export const isSameSegment = (
  a: ChatDraftSegment,
  b: ChatDraftSegment | undefined,
): boolean =>
  b !== undefined &&
  (a._tag === "Text"
    ? b._tag === "Text" && a.text === b.text
    : b._tag === "Token" && isSameToken(a, b));

export const isSameDraft = (a: ChatDraft, b: ChatDraft): boolean =>
  a === b ||
  (a.segments.length === b.segments.length &&
    a.segments.every((segment, index) =>
      isSameSegment(segment, b.segments[index]),
    ));

/** `draft` with the tokens that `changed` holds, by `id`, as they are there. */
export const withTokens = (
  draft: ChatDraft,
  changed: ReadonlyMap<string, ChatDraftSegment>,
): ChatDraft => ({
  segments: draft.segments.map((segment) =>
    segment._tag === "Token"
      ? (changed.get(segment.token.id) ?? segment)
      : segment,
  ),
});

const unitsOf = (draft: ChatDraft) =>
  draft.segments.flatMap((segment) =>
    segment._tag === "Text"
      ? Array.from({ length: segment.text.length }, (_, index) =>
          segment.text.charAt(index),
        )
      : [`token ${segment.token.id}`],
  );

/**
 * Where a caret at `offset` of `from` belongs once the draft is `to`: beside
 * the same text when that is still there, else as near as `to` allows.
 */
export const moveOffset = (
  from: ChatDraft,
  to: ChatDraft,
  offset: number,
): number => {
  const before = unitsOf(from);
  const after = unitsOf(to);
  const shorter = Math.min(before.length, after.length);
  let prefix = 0;
  while (prefix < shorter && before[prefix] === after[prefix]) prefix += 1;
  if (offset <= prefix && offset < before.length) return offset;
  let suffix = 0;
  while (
    suffix < shorter - prefix &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
  )
    suffix += 1;
  return before.length - offset <= suffix
    ? after.length - (before.length - offset)
    : Math.min(offset, after.length);
};

/** Where `range` of `from` is in `to`, if the same text is still there. */
export const moveRange = (
  from: ChatDraft,
  to: ChatDraft,
  range: ChatDraftRange,
): ChatDraftRange | undefined => {
  const before = unitsOf(from);
  const after = unitsOf(to);
  const delta = after.length - before.length;
  if (before.slice(0, range.end).every((unit, index) => unit === after[index]))
    return range;
  if (range.start + delta < 0) return undefined;
  return before
    .slice(range.start)
    .every((unit, index) => unit === after[range.start + delta + index])
    ? { start: range.start + delta, end: range.end + delta }
    : undefined;
};

/** `prefix-N`, with the first `N` that no id in `taken` has. */
export const freshId = (prefix: string, taken: ReadonlySet<string>): string => {
  let next = 1;
  while (taken.has(`${prefix}-${String(next)}`)) next += 1;
  return `${prefix}-${String(next)}`;
};
