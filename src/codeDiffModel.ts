// Copyright (c) Meta Platforms, Inc. and affiliates.

import {
  type CodeDiffSource,
  splitUnifiedDiff,
} from "@astryxdesign/core/CodeDiff";

import { LOCALE } from "./locale.ts";

const graphemes = new Intl.Segmenter(LOCALE, { granularity: "grapheme" });

export interface DiffLine {
  readonly kind: "context" | "added" | "removed";
  readonly text: string;
  readonly old: number | undefined;
  readonly new: number | undefined;
}

export interface DiffHunk {
  readonly header: string;
  readonly lines: readonly DiffLine[];
}

interface Edit {
  readonly kind: DiffLine["kind"];
  readonly text: string;
}

const splitLines = (text: string | null) =>
  text === null || text === ""
    ? []
    : text.replaceAll("\r\n", "\n").replace(/\n$/u, "").split("\n");

const WORK_LIMIT = 250_000;

const editScript = (
  before: readonly string[],
  after: readonly string[],
): readonly Edit[] => {
  let start = 0;
  let oldEnd = before.length;
  let newEnd = after.length;
  while (start < oldEnd && start < newEnd && before[start] === after[start])
    start += 1;
  while (
    oldEnd > start &&
    newEnd > start &&
    before[oldEnd - 1] === after[newEnd - 1]
  ) {
    oldEnd -= 1;
    newEnd -= 1;
  }
  const out: Edit[] = before
    .slice(0, start)
    .map((text) => ({ kind: "context", text }));
  const oldMiddle = before.slice(start, oldEnd);
  const newMiddle = after.slice(start, newEnd);
  const oldLength = oldMiddle.length;
  const newLength = newMiddle.length;
  if (
    oldLength === 0 ||
    newLength === 0 ||
    oldLength * newLength > WORK_LIMIT
  ) {
    for (const text of oldMiddle) out.push({ kind: "removed", text });
    for (const text of newMiddle) out.push({ kind: "added", text });
  } else {
    const columns = newLength + 1;
    const length = new Uint32Array((oldLength + 1) * columns);
    for (let i = oldLength - 1; i >= 0; i -= 1) {
      for (let j = newLength - 1; j >= 0; j -= 1) {
        const at = i * columns + j;
        length[at] =
          oldMiddle[i] === newMiddle[j]
            ? 1 + (length[at + columns + 1] ?? 0)
            : Math.max(length[at + columns] ?? 0, length[at + 1] ?? 0);
      }
    }
    let i = 0;
    let j = 0;
    while (i < oldLength || j < newLength) {
      const old = oldMiddle[i];
      const next = newMiddle[j];
      const at = i * columns + j;
      if (old !== undefined && old === next) {
        out.push({ kind: "context", text: old });
        i += 1;
        j += 1;
      } else if (
        old !== undefined &&
        (next === undefined ||
          (length[at + columns] ?? 0) >= (length[at + 1] ?? 0))
      ) {
        out.push({ kind: "removed", text: old });
        i += 1;
      } else if (next !== undefined) {
        out.push({ kind: "added", text: next });
        j += 1;
      }
    }
  }
  for (const text of before.slice(oldEnd)) out.push({ kind: "context", text });
  return out;
};

const numbered = (edit: Edit, old: number, next: number): DiffLine => ({
  ...edit,
  old: edit.kind === "added" ? undefined : old,
  new: edit.kind === "removed" ? undefined : next,
});

const fromText = (before: string | null, after: string | null, context = 3) => {
  const edits = editScript(splitLines(before), splitLines(after));
  const keep = Number.isFinite(context) ? Math.max(0, Math.floor(context)) : 3;
  const bounds: { start: number; end: number }[] = [];
  let old = 1;
  let next = 1;
  const positions = edits.map((edit, index) => {
    const position = { old, next, line: numbered(edit, old, next) };
    if (edit.kind !== "added") old += 1;
    if (edit.kind !== "removed") next += 1;
    if (edit.kind !== "context") {
      const start = Math.max(0, index - keep);
      const end = Math.min(edits.length, index + keep + 1);
      const prior = bounds.at(-1);
      if (prior !== undefined && start <= prior.end)
        prior.end = Math.max(prior.end, end);
      else bounds.push({ start, end });
    }
    return position;
  });
  return bounds.flatMap(({ start, end }): DiffHunk[] => {
    const first = positions[start];
    if (first === undefined) return [];
    const lines = positions.slice(start, end).map(({ line }) => line);
    const oldCount = lines.filter(({ old }) => old !== undefined).length;
    const newCount = lines.filter(({ new: next }) => next !== undefined).length;
    const range = (position: number, count: number) =>
      count === 0
        ? `${String(position - 1)},0`
        : count === 1
          ? String(position)
          : `${String(position)},${String(count)}`;
    return [
      {
        header: `@@ -${range(first.old, oldCount)} +${range(first.next, newCount)} @@`,
        lines,
      },
    ];
  });
};

const fromPatch = (patch: string): readonly DiffHunk[] => {
  const hunks: { header: string; lines: DiffLine[] }[] = [];
  let old = 0;
  let next = 0;
  let oldRemaining = 0;
  let newRemaining = 0;
  for (const raw of splitLines(patch)) {
    const match =
      /^@@ -(?<oldLine>\d+)(?:,(?<oldCount>\d+))? \+(?<newLine>\d+)(?:,(?<newCount>\d+))? @@/u.exec(
        raw,
      );
    if (match?.groups !== undefined) {
      const { oldLine, oldCount, newLine, newCount } = match.groups;
      old = Number(oldLine);
      oldRemaining = Number(oldCount ?? 1);
      next = Number(newLine);
      newRemaining = Number(newCount ?? 1);
      hunks.push({ header: raw, lines: [] });
      continue;
    }
    const hunk = hunks.at(-1);
    const mark = raw[0] ?? " ";
    if (hunk === undefined || (oldRemaining <= 0 && newRemaining <= 0))
      continue;
    if (mark !== "+" && mark !== "-" && mark !== " ") continue;
    const kind = mark === "+" ? "added" : mark === "-" ? "removed" : "context";
    if (
      (kind !== "added" && oldRemaining <= 0) ||
      (kind !== "removed" && newRemaining <= 0)
    )
      continue;
    hunk.lines.push(numbered({ kind, text: raw.slice(1) }, old, next));
    if (kind !== "added") {
      old += 1;
      oldRemaining -= 1;
    }
    if (kind !== "removed") {
      next += 1;
      newRemaining -= 1;
    }
  }
  return hunks;
};

export const readCodeDiff = (source: CodeDiffSource) => {
  const file =
    source.patch === undefined ? undefined : splitUnifiedDiff(source.patch)[0];
  const path = source.path ?? file?.path ?? source.oldPath ?? file?.oldPath;
  const oldPath =
    source.oldPath ?? (file?.change === "renamed" ? file.oldPath : undefined);
  const status =
    oldPath !== undefined && path !== oldPath
      ? "renamed"
      : (file?.change ??
        (source.before === null
          ? "added"
          : source.after === null
            ? "deleted"
            : "modified"));
  const hunks =
    source.patch === undefined
      ? fromText(source.before, source.after, source.contextLines)
      : fromPatch(file?.patch ?? source.patch);
  let added = 0;
  let removed = 0;
  for (const { lines } of hunks)
    for (const line of lines) {
      if (line.kind === "added") added += 1;
      if (line.kind === "removed") removed += 1;
    }
  return { path, oldPath, status, hunks, added, removed };
};

export const pairedLines = (lines: readonly DiffLine[]) => {
  const pairs: (readonly [DiffLine | undefined, DiffLine | undefined])[] = [];
  let old: DiffLine[] = [];
  let next: DiffLine[] = [];
  const flush = () => {
    for (let i = 0; i < Math.max(old.length, next.length); i += 1)
      pairs.push([old[i], next[i]]);
    old = [];
    next = [];
  };
  for (const line of lines) {
    if (line.kind === "context") {
      flush();
      pairs.push([line, line]);
    } else if (line.kind === "added") next.push(line);
    else {
      if (next.length > 0) flush();
      old.push(line);
    }
  }
  flush();
  return pairs;
};

export type Range = readonly [start: number, end: number];

export const inlineChanges = (
  old: string,
  next: string,
  kind: "word" | "char",
): readonly [readonly Range[], readonly Range[]] => {
  const units = (line: string) =>
    kind === "char"
      ? Array.from(graphemes.segment(line), ({ segment }) => segment)
      : (line.match(/\p{L}+|\p{N}+|\s+|[^\p{L}\p{N}\s]/gu) ?? []);
  const before = units(old);
  const after = units(next);
  if (before.length * after.length > WORK_LIMIT) return [[], []];
  const edits = editScript(before, after);
  const withoutWhitespace = (text: string) =>
    text.replaceAll(/\s/gu, "").length;
  const shared = edits.reduce(
    (sum, edit) =>
      edit.kind === "context" ? sum + withoutWhitespace(edit.text) : sum,
    0,
  );
  if (
    shared === 0 ||
    shared * 2 < Math.min(withoutWhitespace(old), withoutWhitespace(next))
  )
    return [[], []];
  const ranges = (which: "removed" | "added") => {
    const result: Range[] = [];
    let offset = 0;
    let start: number | undefined;
    let significant = false;
    const flush = () => {
      if (start !== undefined && significant) result.push([start, offset]);
      start = undefined;
      significant = false;
    };
    for (const { kind, text } of edits) {
      if (kind === "context") {
        flush();
        offset += text.length;
      } else if (kind === which) {
        start ??= offset;
        significant ||= /\S/u.test(text);
        offset += text.length;
      }
    }
    flush();
    return result;
  };
  return [ranges("removed"), ranges("added")];
};
