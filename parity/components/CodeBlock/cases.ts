import { dracula } from "@astryxdesign/core/theme/syntax";

import type { CodeBlockProps as PortCodeBlockProps } from "#astryx-effect/CodeBlock.ts";
import type { Case, Node } from "#parity/cases.ts";
import { W } from "#parity/shared/cases.ts";

// A built-in language by name, text for the caller's controls, and no Copy
// status, which Astryx keeps in its own state.
type CodeBlockProps = Omit<
  PortCodeBlockProps<never>,
  "xstyle" | "endContent" | "onCopyPress" | "copyStatus" | "language"
> & {
  readonly language?: string | undefined;
  readonly endContent?: string | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly CodeBlock: {
      readonly props: CodeBlockProps;
      readonly children: readonly [];
    };
  }
}

const TS = [
  'import * as Effect from "effect/Effect";',
  "",
  "// Doubles a number after a pause.",
  "export const double = (n: number): Effect.Effect<number> =>",
  '  Effect.as(Effect.sleep("1 second"), n * 2);',
].join("\n");

const DIFF = [
  "--- a/count.ts",
  "+++ b/count.ts",
  "@@ -1,3 +1,3 @@",
  " const start = 0;",
  "-let count = start;",
  "+const count = start + 1;",
  " export { count };",
].join("\n");

const SAMPLES = {
  python: 'def greet(name: str) -> str:\n    return f"Hello, {name}"  # 42',
  json: '{\n  "name": "astryx-effect",\n  "private": true,\n  "version": 1\n}',
  css: ".card {\n  color: red;\n  padding: 4px !important;\n}",
  bash: 'for f in *.ts; do\n  echo "$f"\ndone',
  html: '<a href="/docs" class="link">Docs</a>',
} as const;

const codeBlock = (props: Partial<CodeBlockProps> = {}): Node => ({
  component: "CodeBlock",
  props: { code: TS, language: "typescript", ...props },
  children: [],
});

const WIDE = 560;

export const cases: readonly Case[] = [
  {
    id: "codeblock-disclosure-open",
    width: WIDE,
    node: codeBlock({
      title: "double.ts",
      isCollapsible: true,
      collapsibleThreshold: 1,
    }),
  },
  { id: "codeblock-typescript", width: WIDE, node: codeBlock() },
  {
    id: "codeblock-highlight-ranges",
    width: WIDE,
    node: codeBlock({ highlightMode: "ranges", syntaxTheme: dracula }),
  },
  {
    id: "codeblock-plaintext",
    width: W,
    node: codeBlock({ code: "Plain text, no header", language: undefined }),
  },
  {
    id: "codeblock-title",
    width: WIDE,
    node: codeBlock({ title: "double.ts" }),
  },
  {
    id: "codeblock-title-no-language",
    width: WIDE,
    node: codeBlock({ title: "double.ts", hasLanguageLabel: false }),
  },
  {
    id: "codeblock-no-copy",
    width: WIDE,
    node: codeBlock({ hasCopyButton: false }),
  },
  {
    id: "codeblock-corner-copy",
    width: WIDE,
    node: codeBlock({ hasLanguageLabel: false }),
  },
  {
    id: "codeblock-line-numbers",
    width: WIDE,
    node: codeBlock({ hasLineNumbers: true }),
  },
  {
    id: "codeblock-start-line-highlight",
    width: WIDE,
    node: codeBlock({
      hasLineNumbers: true,
      startLineNumber: 98,
      highlightLines: [99, 101],
    }),
  },
  {
    id: "codeblock-highlight-lines",
    width: WIDE,
    node: codeBlock({ highlightLines: [3] }),
  },
  {
    id: "codeblock-diff",
    width: WIDE,
    node: codeBlock({ code: DIFF, isDiff: true }),
  },
  {
    id: "codeblock-diff-line-numbers",
    width: WIDE,
    node: codeBlock({ code: DIFF, isDiff: true, hasLineNumbers: true }),
  },
  {
    id: "codeblock-diff-plaintext",
    width: WIDE,
    node: codeBlock({ code: DIFF, isDiff: true, language: undefined }),
  },
  { id: "codeblock-scroll", width: W, node: codeBlock() },
  { id: "codeblock-wrapped", width: W, node: codeBlock({ isWrapped: true }) },
  {
    id: "codeblock-wrapped-line-numbers",
    width: W,
    node: codeBlock({ isWrapped: true, hasLineNumbers: true }),
  },
  {
    id: "codeblock-max-height",
    width: WIDE,
    node: codeBlock({ maxHeight: 60 }),
  },
  { id: "codeblock-size-sm", width: WIDE, node: codeBlock({ size: "sm" }) },
  {
    id: "codeblock-size-sm-corner",
    width: WIDE,
    node: codeBlock({ size: "sm", hasLanguageLabel: false }),
  },
  {
    id: "codeblock-width-full",
    width: WIDE,
    node: codeBlock({ width: "100%" }),
  },
  {
    id: "codeblock-container-section",
    width: WIDE,
    node: codeBlock({ container: "section" }),
  },
  ...(["card", "section"] as const).map((container) => ({
    id: `codeblock-syntax-theme-${container}`,
    width: WIDE,
    node: codeBlock({ syntaxTheme: dracula, container }),
  })),
  {
    id: "codeblock-end-content",
    width: WIDE,
    node: codeBlock({ title: "double.ts", endContent: "v2" }),
  },
  {
    id: "codeblock-end-content-corner",
    width: WIDE,
    node: codeBlock({ hasLanguageLabel: false, endContent: "v2" }),
  },
  ...Object.entries(SAMPLES).map(([language, code]) => ({
    id: `codeblock-language-${language}`,
    width: WIDE,
    node: codeBlock({ code, language }),
  })),
];
