import { expect, test } from "vite-plus/test";

import {
  diffHunks,
  parseProvenance,
  stylexBlocks,
  withoutComments,
} from "#scripts/lib/astryx-provenance.ts";

test("reads the version and every path a comment names, across its lines", () => {
  const source = [
    'import * as stylex from "@stylexjs/stylex";',
    "",
    "// Copied from Astryx 0.7.17: `anchorWrapper` from `Popover/Popover.tsx`, the",
    "// box; `surface` from",
    "// `Popover/usePopover.tsx` and again `Popover/Popover.tsx`.",
    "const styles = stylex.create({",
    "  // not provenance: `Other/Other.tsx`",
    "});",
    "/**",
    " * Copied from Astryx 0.7.18 `Layout/layoutEdges.stylex.ts`, which it keeps",
    " * private.",
    " */",
    "/** Astryx's `Text`, ported from Astryx 0.7.17 `Text/Text.tsx`. */",
  ].join("\n");
  expect(parseProvenance(source)).toEqual([
    {
      line: 3,
      version: "0.7.17",
      paths: ["Popover/Popover.tsx", "Popover/usePopover.tsx"],
    },
    { line: 10, version: "0.7.18", paths: ["Layout/layoutEdges.stylex.ts"] },
    { line: 13, version: "0.7.17", paths: ["Text/Text.tsx"] },
  ]);
});

test("reads a lowercase marker, a version wrapped onto the next line, and a lowercase folder", () => {
  const source = [
    "/**",
    " * Astryx's glyphs, copied from Astryx 0.7.18 `Icon/defaultIcons.tsx`.",
    " */",
    "",
    "/**",
    " * Astryx's `SegmentedControl`, ported from Astryx",
    " * 0.7.18 `SegmentedControl/SegmentedControl.tsx` and",
    " * `motion/reducedMotion.stylex.ts`.",
    " */",
  ].join("\n");
  expect(parseProvenance(source)).toEqual([
    { line: 2, version: "0.7.18", paths: ["Icon/defaultIcons.tsx"] },
    {
      line: 6,
      version: "0.7.18",
      paths: [
        "SegmentedControl/SegmentedControl.tsx",
        "motion/reducedMotion.stylex.ts",
      ],
    },
  ]);
});

test("ends a comment at the next provenance marker", () => {
  const source = [
    "// Copied from Astryx 0.7.17 `Spinner/Spinner.tsx`.",
    "// Copied from Astryx 0.7.17 `Spinner/spinnerRotor.ts`.",
  ].join("\n");
  expect(parseProvenance(source).map((p) => p.paths)).toEqual([
    ["Spinner/Spinner.tsx"],
    ["Spinner/spinnerRotor.ts"],
  ]);
});

test("keeps a unified diff's hunks and drops its headers", () => {
  const diff = [
    "diff --git a/x b/x",
    "--- a/x",
    "+++ b/x",
    "@@ -1 +1 @@",
    "-a",
    "+b",
    "",
  ].join("\n");
  expect(diffHunks(diff)).toBe("@@ -1 +1 @@\n-a\n+b");
  expect(diffHunks("")).toBe("");
});

test("takes each top-level StyleX declaration whole, past parens in strings and comments", () => {
  const source = [
    'import * as stylex from "@stylexjs/stylex";',
    "const LABEL = 'a)';",
    "const styles = stylex.create({",
    "  // a stray ) in a comment",
    "  root: { width: 'calc((100% - 2px) / 2)', content: \"')'\" },",
    "});",
    "function Thing() {}",
    "export const marker: ReturnType<typeof stylex.defineMarker> =",
    "  stylex.defineMarker();",
    "export const consts = stylex.defineConsts({ factor: '(1 - 0)' });",
  ].join("\n");
  expect(stylexBlocks(source)).toEqual([
    [
      "const styles = stylex.create({",
      "  // a stray ) in a comment",
      "  root: { width: 'calc((100% - 2px) / 2)', content: \"')'\" },",
      "});",
    ].join("\n"),
    [
      "export const marker: ReturnType<typeof stylex.defineMarker> =",
      "  stylex.defineMarker();",
    ].join("\n"),
    "export const consts = stylex.defineConsts({ factor: '(1 - 0)' });",
  ]);
});

test("drops a StyleX block's comments and the lines they leave blank, not its strings", () => {
  const block = [
    "const styles = stylex.create({",
    "  // the box",
    "  root: { content: '// kept', /* inline */ width: 1 },",
    "  /**",
    "   * gone",
    "   */",
    "",
    '  url: "a/*b*/c",',
    "});",
  ].join("\n");
  expect(withoutComments(block)).toBe(
    [
      "const styles = stylex.create({",
      "  root: { content: '// kept',  width: 1 },",
      '  url: "a/*b*/c",',
      "});",
    ].join("\n"),
  );
});
