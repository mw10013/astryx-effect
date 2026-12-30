// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `CodeBlock`, ported from Astryx 0.7.35 `CodeBlock/CodeBlock.tsx`
 * to an Effect UI view function: a `<pre>` with an optional header (title and
 * language), the code in a scrolling viewport, and Copy. Highlighting is
 * Astryx's own: `tokenize` from `@astryxdesign/core/CodeBlock` with its
 * built-in grammars, or a language value such as
 * `@astryxdesign/core/CodeBlock/languages/graphql`. Synchronous highlighting
 * renders token spans in the server HTML. A supported browser can draw
 * Custom Highlight ranges when requested. Long blocks with a key and string
 * language render plain text until highlighting finishes. The styles are
 * copied, since Astryx keeps them private.
 *
 * Copy is the caller's, as a kit component's state is: `onCopyPress` is the
 * message it sends, the caller answers with `$.run(CopyCode.make({ code }))`
 * mapped to its own message, and stores the status the Command streams in
 * `copyStatus`.
 *
 * Left out: the viewport's measured tab stop (a browser that makes scrollers focusable
 * still reaches it, with Astryx's ring); Copy's "Copy
 * code" tooltip; the syntax fallback
 * colors Astryx injects when a theme sets none.
 */

import {
  type CodeLanguage,
  SYNC_TOKENIZE_THRESHOLD,
  tokenize,
  tokenizeAsync,
} from "@astryxdesign/core/CodeBlock";
import {
  type SyntaxThemeDefinition,
  syntaxThemeStyle,
} from "@astryxdesign/core/theme/syntax";
import {
  borderVars,
  colorVars,
  focusVars,
  fontWeightVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Command from "effect/ui/Command";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as KitCollapsible from "effect/ui/kit/Collapsible";
import * as Mount from "effect/ui/Mount";
import * as Subscription from "effect/ui/Subscription";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Announcement } from "./Announcement.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  classOf,
  cssSize,
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { scrollEdgeFade } from "./scrollEdgeFade.ts";

export type { CodeLanguage } from "@astryxdesign/core/CodeBlock";

// Copied from Astryx 0.7.35 `CodeBlock/CodeBlock.tsx`.
const containerStyles = stylex.create({
  card: {
    borderRadius: radiusVars["--radius-element"],
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderColor: colorVars["--color-border"],
  },
  section: {
    borderRadius: 0,
    borderWidth: 0,
    borderStyle: "none",
    borderColor: "transparent",
    "--color-syntax-background": "transparent",
  },
});

// Copied from Astryx 0.7.35 `CodeBlock/CodeBlock.tsx`.
const dynamicStyles = stylex.create({
  width: (value: string) => ({
    width: value,
    minWidth: value === "fit-content" ? "min(100%, 400px)" : null,
    maxWidth: value === "fit-content" ? "100%" : null,
  }),
  gutterWidth: (digits: number) => ({
    "--_codeblock-gutter-width": `${String(digits)}ch`,
  }),
});

// Copied from Astryx 0.7.35 `CodeBlock/CodeBlock.tsx`, without the collapse
// styles.
const styles = stylex.create({
  root: {
    "--_codeblock-direction": { default: "ltr", ":dir(rtl)": "rtl" },
    position: "relative",
    isolation: "isolate",
    display: "flex",
    flexDirection: "column",
    margin: 0,
    backgroundColor: "var(--color-syntax-background)",
    overflow: "hidden",
  },
  disclosure: { display: "contents" },
  collapseTrigger: { cursor: "pointer", userSelect: "none" },
  collapseChevron: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: 14,
    height: 14,
    marginInlineEnd: spacingVars["--spacing-1"],
    overflow: "hidden",
    color: "var(--color-syntax-comment)",
    transform: { default: null, ":dir(rtl)": "scaleX(-1)" },
  },
  chevronExpanded: { transform: "rotate(90deg)" },
  chunk: { contentVisibility: "auto" },
  chunkSize: (lines: number) => ({
    containIntrinsicBlockSize: `auto calc(${String(lines)} * ${typeScaleVars["--text-code-leading"]})`,
  }),
  viewport: {
    minHeight: 0,
  },
  viewportFocusRingInset: {
    outlineOffset: {
      default: null,
      ":focus-visible": `calc(-1 * ${focusVars["--focus-outline-width"]})`,
    },
  },
  rootCorner: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) auto",
    gridTemplateRows: "minmax(0, 1fr)",
  },
  headerRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    paddingInline: spacingVars["--spacing-4"],
    backgroundColor: "var(--color-syntax-background)",
    position: "sticky",
    top: 0,
    zIndex: 1,
  },
  header: {
    display: "flex",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
    padding: 0,
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    color: "inherit",
    font: "inherit",
    textAlign: "start",
  },
  headerWithDivider: {
    paddingBlock: spacingVars["--spacing-2"],
    borderBottomWidth: borderVars["--border-width"],
    borderBottomStyle: "solid",
    borderBottomColor: colorVars["--color-border"],
  },
  headerCompact: {
    paddingBlock: spacingVars["--spacing-2"],
  },
  headerTitle: {
    display: "flex",
    alignItems: "center",
    minWidth: 0,
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
    "--_astryx-text-overflow-wrap": "anywhere",
    fontSize: typeScaleVars["--text-supporting-size"],
    fontFamily: typographyVars["--font-family-code"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    color: "var(--color-syntax-comment)",
    margin: 0,
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
  codeWrapper: {
    display: "flex",
    minWidth: "fit-content",
  },
  codeWrapperCompact: {
    marginBlockStart: `calc(-1 * ${spacingVars["--spacing-2"]})`,
  },
  code: {
    display: "block",
    flex: 1,
    minWidth: "max-content",
    direction: "var(--_codeblock-direction)",
    paddingBlock: spacingVars["--spacing-3"],
    paddingInline: spacingVars["--spacing-4"],
    margin: 0,
    fontFamily: typographyVars["--font-family-code"],
    color: "var(--color-syntax-variable)",
    tabSize: 2,
    whiteSpace: "pre",
    wordBreak: "normal",
    overflowWrap: "normal",
  },
  codeWrapped: {
    minWidth: "auto",
    whiteSpace: "pre-wrap",
    wordBreak: "normal",
    overflowWrap: "anywhere",
    "--_astryx-text-overflow-wrap": "anywhere",
  },
  codeNumbered: {
    position: "relative",
    "::after": {
      content: '""',
      position: "absolute",
      insetBlock: 0,
      insetInlineStart: `calc(${spacingVars["--spacing-4"]} + var(--_codeblock-gutter-width) + ${spacingVars["--spacing-3"]})`,
      width: 0,
      borderInlineStartWidth: borderVars["--border-width"],
      borderInlineStartStyle: "solid",
      borderInlineStartColor: colorVars["--color-border"],
      pointerEvents: "none",
    },
  },
  line: {
    lineHeight: typeScaleVars["--text-code-leading"],
  },
  lineNumbered: {
    display: "grid",
    gridTemplateColumns: "var(--_codeblock-gutter-width) 1fr",
    columnGap: `calc(${spacingVars["--spacing-3"]} + ${borderVars["--border-width"]} + ${spacingVars["--spacing-4"]})`,
    "::before": {
      content: stylex.firstThatWorks('attr(data-line) / ""', "attr(data-line)"),
      gridColumn: "1",
      alignSelf: "start",
      textAlign: "end",
      color: "var(--color-syntax-punctuation)",
      userSelect: "none",
      fontFamily: typographyVars["--font-family-code"],
    },
  },
  lineContent: {
    display: "block",
    minWidth: 0,
  },
  lineHighlighted: {
    backgroundColor: colorVars["--color-accent-muted"],
    marginInline: `calc(-1 * ${spacingVars["--spacing-4"]})`,
    paddingInline: spacingVars["--spacing-4"],
  },
  lineAdded: {
    backgroundColor: "var(--color-syntax-added)",
    marginInline: `calc(-1 * ${spacingVars["--spacing-4"]})`,
    paddingInline: spacingVars["--spacing-4"],
    "::before": { color: "var(--color-syntax-added-marker)" },
  },
  lineRemoved: {
    backgroundColor: "var(--color-syntax-removed)",
    marginInline: `calc(-1 * ${spacingVars["--spacing-4"]})`,
    paddingInline: spacingVars["--spacing-4"],
    "::before": { color: "var(--color-syntax-removed-marker)" },
  },
  lineDiffHeader: {
    backgroundColor: "var(--color-syntax-diff-header)",
    color: "var(--color-syntax-punctuation)",
    marginInline: `calc(-1 * ${spacingVars["--spacing-4"]})`,
    paddingInline: spacingVars["--spacing-4"],
  },
  lineDiff: {
    display: "grid",
    gridTemplateColumns: "1ch 1fr",
    columnGap: spacingVars["--spacing-2"],
  },
  lineDiffNumbered: {
    gridTemplateColumns: "var(--_codeblock-gutter-width) auto 1fr",
    columnGap: 0,
  },
  diffMarker: {
    color: colorVars["--color-text-secondary"],
    userSelect: "none",
    whiteSpace: "pre",
  },
  diffMarkerNumbered: {
    marginInlineStart: `calc(${spacingVars["--spacing-3"]} + ${borderVars["--border-width"]} + ${spacingVars["--spacing-4"]})`,
    marginInlineEnd: spacingVars["--spacing-2"],
  },
  diffMarkerAdded: {
    color: "var(--color-syntax-added-marker)",
  },
  diffMarkerRemoved: {
    color: "var(--color-syntax-removed-marker)",
  },
  sizeSm: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
  sizeMd: {
    fontSize: typeScaleVars["--text-code-size"],
    lineHeight: typeScaleVars["--text-code-leading"],
  },
  copyButton: {
    color: "var(--color-syntax-comment)",
  },
  cornerCluster: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    alignSelf: "start",
    marginInline: spacingVars["--spacing-2"],
  },
  headerControls: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    flexShrink: 0,
  },
  cornerClusterMd: {
    blockSize: `calc(2 * ${spacingVars["--spacing-3"]} + ${typeScaleVars["--text-code-size"]} * ${typeScaleVars["--text-code-leading"]})`,
  },
  cornerClusterSm: {
    blockSize: `calc(2 * ${spacingVars["--spacing-3"]} + ${typeScaleVars["--text-supporting-size"]} * ${typeScaleVars["--text-code-leading"]})`,
  },
});

// Copied from Astryx 0.7.35 `CodeBlock/highlightStyles.ts`: the span colors,
// which Astryx injects into the page at runtime as `.astryx-token-<type>`
// rules.
const tokenStyles = stylex.create({
  keyword: { color: "var(--color-syntax-keyword)" },
  string: { color: "var(--color-syntax-string)" },
  comment: { color: "var(--color-syntax-comment)" },
  number: { color: "var(--color-syntax-number)" },
  function: { color: "var(--color-syntax-function)" },
  type: { color: "var(--color-syntax-type)" },
  tag: { color: "var(--color-syntax-tag)" },
  attribute: { color: "var(--color-syntax-attribute)" },
  property: { color: "var(--color-syntax-property)" },
  operator: { color: "var(--color-syntax-operator)" },
  constant: { color: "var(--color-syntax-constant)" },
  punctuation: { color: "var(--color-syntax-punctuation)" },
  variable: { color: "var(--color-syntax-variable)" },
});

const rangeStyles = stylex.create({
  code: {
    "::highlight(astryx-code-keyword)": {
      color: "var(--color-syntax-keyword)",
    },
    "::highlight(astryx-code-string)": { color: "var(--color-syntax-string)" },
    "::highlight(astryx-code-comment)": {
      color: "var(--color-syntax-comment)",
    },
    "::highlight(astryx-code-number)": { color: "var(--color-syntax-number)" },
    "::highlight(astryx-code-function)": {
      color: "var(--color-syntax-function)",
    },
    "::highlight(astryx-code-type)": { color: "var(--color-syntax-type)" },
    "::highlight(astryx-code-tag)": { color: "var(--color-syntax-tag)" },
    "::highlight(astryx-code-attribute)": {
      color: "var(--color-syntax-attribute)",
    },
    "::highlight(astryx-code-property)": {
      color: "var(--color-syntax-property)",
    },
    "::highlight(astryx-code-operator)": {
      color: "var(--color-syntax-operator)",
    },
    "::highlight(astryx-code-constant)": {
      color: "var(--color-syntax-constant)",
    },
    "::highlight(astryx-code-punctuation)": {
      color: "var(--color-syntax-punctuation)",
    },
    "::highlight(astryx-code-variable)": {
      color: "var(--color-syntax-variable)",
    },
  },
});

const isTokenType = (type: string): type is keyof typeof tokenStyles =>
  Object.hasOwn(tokenStyles, type);

export type CodeBlockSize = "sm" | "md";
export type CodeBlockContainer = "card" | "section";
export type CodeBlockHighlightMode = "auto" | "ranges" | "spans";

/** What Copy shows: its copy glyph, the check after a copy, or the cross after a failed one. */
export type CodeBlockCopyStatus = "idle" | "copied" | "failed";

export interface CodeBlockProps<M, R = never> {
  readonly code: string;
  /** Distinguishes sibling disclosures and enables async highlighting of long blocks. */
  readonly key?: string | undefined;
  readonly isCollapsible?: boolean | undefined;
  readonly collapsibleThreshold?: number | undefined;
  /** A built-in identifier such as `typescript`, or a language value. `plaintext` by default. */
  readonly language?: string | CodeLanguage | undefined;
  /** Spans by default. `auto` selects ranges on supported browsers outside WebKit. */
  readonly highlightMode?: CodeBlockHighlightMode | undefined;
  /** A filename or label in the header. */
  readonly title?: string | undefined;
  /** The language in the header, `true` by default. */
  readonly hasLanguageLabel?: boolean | undefined;
  readonly hasLineNumbers?: boolean | undefined;
  /** The first line's number; values below 1 are 1. */
  readonly startLineNumber?: number | undefined;
  /** Line numbers to highlight, in the gutter's numbering. */
  readonly highlightLines?: readonly number[] | undefined;
  /** Draws the code as a unified diff over `language`. */
  readonly isDiff?: boolean | undefined;
  /** Draws Copy; `true` by default when `onCopyPress` is given. */
  readonly hasCopyButton?: boolean | undefined;
  /** The message Copy sends when pressed. */
  readonly onCopyPress?: M | undefined;
  /** What Copy shows, `idle` by default; the caller stores what `CopyCode` streams. */
  readonly copyStatus?: CodeBlockCopyStatus | undefined;
  /** Change after another clipboard result to repeat the same announcement. */
  readonly copyAnnouncementKey?: string | number | undefined;
  /** The caller's controls, before Copy. */
  readonly endContent?: View.Input<M, R>;
  /** Wraps long lines instead of scrolling them. */
  readonly isWrapped?: boolean | undefined;
  /** The viewport's maximum height, past which it scrolls; a number is pixels. */
  readonly maxHeight?: number | string | undefined;
  readonly size?: CodeBlockSize | undefined;
  /** Any CSS width, `fit-content` by default. */
  readonly width?: string | undefined;
  /** `card` by default, bordered; `section` blends into its surface. */
  readonly container?: CodeBlockContainer | undefined;
  /**
   * The colors of this block's code, from `defineSyntaxTheme` or a preset. The
   * nearest `SyntaxTheme`'s, else the theme's, when left out.
   */
  readonly syntaxTheme?: SyntaxThemeDefinition | undefined;
  /** StyleX styles merged after the root's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const CodeBlockOmittedProps = {
  className: sharedOmissions.className,
  style: sharedOmissions.style,
  ref: sharedOmissions.ref,
  onCopy: {
    rule: "react-runtime",
    reason:
      "A callback after the write; the caller runs `CopyCode`, whose statuses are its own messages.",
  },
  onCopyError: {
    rule: "react-runtime",
    reason: "A callback; `CopyCode` streams `failed` for a refused write.",
  },
  tokenizer: {
    rule: "out-of-scope",
    reason:
      "Deprecated; a language value made with `createCodeLanguage` takes the same function.",
  },
} satisfies OmittedProps;

// Copied from Astryx 0.7.35 `hooks/useClipboard.ts`: `DEFAULT_RESET_AFTER_MS`.
const COPY_STATUS_DURATION = Duration.seconds(2);

/**
 * Writes `code` to the clipboard, then streams `copied` or `failed`, and
 * `idle` two seconds later, as Astryx shows Copy's check or cross. The write
 * starts as the body does, inside the press that issued it, so it keeps the
 * press's user activation. A new press cancels the previous reset timer.
 * Map each status to a message with `Command.map`.
 */
export const CopyCode = Command.make(
  "CodeBlock.CopyCode",
  { args: { code: Schema.String }, stream: true, mode: "switch" },
  ({ code }) =>
    Stream.concat(
      Stream.fromEffect(
        Effect.tryPromise(() => navigator.clipboard.writeText(code)).pipe(
          Effect.match({
            onSuccess: (): CodeBlockCopyStatus => "copied",
            onFailure: (): CodeBlockCopyStatus => "failed",
          }),
        ),
      ),
      Stream.fromEffect(
        Effect.as(Effect.sleep(COPY_STATUS_DURATION), "idle" as const),
      ),
    ),
);

// Copied from Astryx 0.7.35 `CodeBlock/tokenizer.ts`: `splitDiffLines`,
// `diffLineKind` and `fileHeaderLines`, which `@astryxdesign/core/CodeBlock`
// does not export.
type DiffLineKind = "added" | "removed" | "header" | "context";

const fileHeaderLines = (lines: readonly string[]): ReadonlySet<number> => {
  const headers = new Set<number>();
  for (let i = 0; i + 2 < lines.length; i++) {
    if (
      lines[i]?.startsWith("--- ") &&
      lines[i + 1]?.startsWith("+++ ") &&
      lines[i + 2]?.startsWith("@@")
    ) {
      headers.add(i);
      headers.add(i + 1);
    }
  }
  return headers;
};

const diffLineKind = (line: string, isFileHeader: boolean): DiffLineKind =>
  line.startsWith("@@") || isFileHeader
    ? "header"
    : line.startsWith("+")
      ? "added"
      : line.startsWith("-")
        ? "removed"
        : "context";

/** One drawn line: its gutter number, diff kind and glyph, and its code. */
interface CodeLine {
  readonly number: number;
  readonly kind: DiffLineKind;
  /** The diff marker column's text, or undefined outside a diff. */
  readonly glyph: string | undefined;
  /** The text the tokens index; a diff header's is its whole line, untokenized. */
  readonly content: string;
}

const splitLines = (code: string): readonly string[] => {
  const lines = code.split("\n");
  if (lines.length > 1 && lines.at(-1) === "") lines.pop();
  return lines;
};

const codeLines = (
  lines: readonly string[],
  isDiff: boolean,
  start: number,
): readonly CodeLine[] => {
  const fileHeaders = isDiff ? fileHeaderLines(lines) : new Set<number>();
  return lines.map((line, index) => {
    const number = start + index;
    if (!isDiff)
      return { number, kind: "context", glyph: undefined, content: line };
    const kind = diffLineKind(line, fileHeaders.has(index));
    return kind === "header"
      ? { number, kind, glyph: "", content: line }
      : kind === "context" && !line.startsWith(" ")
        ? { number, kind, glyph: "", content: line }
        : { number, kind, glyph: line.slice(0, 1), content: line.slice(1) };
  });
};

type Token = ReturnType<typeof tokenize>[number][number];

/** Astryx's `buildSpanLine`: the line's text with each token in its span. */
const tokenSpans = <M>(
  h: Html.H<M>,
  text: string,
  tokens: readonly Token[],
): View.Children<M, never> => {
  if (tokens.length === 0) return [text === "" ? "​" : text];
  const parts: (View.Content<M> | string)[] = [];
  let cursor = 0;
  for (const token of tokens) {
    if (token.start > cursor) parts.push(text.slice(cursor, token.start));
    const end = Math.min(token.end, text.length);
    parts.push(
      withStyleX(
        h.span.class(`astryx-token-${token.type}`, `xds-token-${token.type}`),
        [isTokenType(token.type) && tokenStyles[token.type]],
      ).children(text.slice(token.start, end)),
    );
    cursor = end;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts;
};

const COPY_LABELS = {
  idle: "Copy code",
  copied: "Copied",
  failed: "Failed to copy value to clipboard.",
} as const satisfies Record<CodeBlockCopyStatus, string>;

const COPY_GLYPHS = {
  idle: "copy",
  copied: "check",
  failed: "close",
} as const satisfies Record<CodeBlockCopyStatus, string>;

const TokenRequest = Schema.Struct({
  source: Schema.String,
  language: Schema.String,
});
const TokenResult = Schema.Struct({
  ...TokenRequest.fields,
  tokens: Schema.Array(
    Schema.Array(
      Schema.Struct({
        type: Schema.String,
        start: Schema.Number,
        end: Schema.Number,
      }),
    ),
  ),
});
const TokenMessage = UiSchema.TaggedEnum({ Tokenized: TokenResult.fields });

const prefersRanges = (
  mode: CodeBlockHighlightMode | undefined,
  view: Window & typeof globalThis,
) =>
  typeof view.Highlight === "function" &&
  view.CSS?.highlights !== undefined &&
  (mode === "ranges" ||
    (mode === "auto" &&
      !/^(?=.*AppleWebKit)(?!.*(?:Chrome|Chromium|Android))/u.test(
        view.navigator.userAgent,
      )));

const drawFallbackTokens = (
  node: Text,
  tokens: readonly Token[],
  fallbacks: Map<Text, HTMLElement>,
) => {
  const text = node.data;
  const overlay = node.ownerDocument.createElement("span");
  let cursor = 0;
  for (const token of tokens) {
    const end = Math.min(token.end, text.length);
    if (token.start < cursor || token.start >= end) continue;
    overlay.append(text.slice(cursor, token.start));
    const span = node.ownerDocument.createElement("span");
    span.className = [
      `astryx-token-${token.type}`,
      `xds-token-${token.type}`,
      isTokenType(token.type) ? classOf(tokenStyles[token.type]) : undefined,
    ].join(" ");
    span.textContent = text.slice(token.start, end);
    overlay.append(span);
    cursor = end;
  }
  if (cursor === 0) return;
  overlay.append(text.slice(cursor));
  node.after(overlay);
  node.data = "";
  fallbacks.set(node, overlay);
};

const addTokenStyle = (
  document: Document,
  styles: HTMLStyleElement | undefined,
  name: string,
  type: string,
) => {
  const style = styles ?? document.createElement("style");
  if (styles === undefined) document.head.append(style);
  const color = CSS.escape(`--color-syntax-${type}`);
  style.sheet?.insertRule(
    `@layer astryx-base { .astryx-code-block code::highlight(${CSS.escape(name)}) { color: var(${color}, currentColor); } }`,
  );
  return style;
};

const ApplyTokenRanges = Mount.make(
  "AstryxCodeBlock.ApplyTokenRanges",
  {
    args: {
      source: Schema.String,
      tokens: TokenResult.fields.tokens,
      mode: Schema.Literals(["auto", "ranges", "spans"]),
    },
  },
  (code: HTMLElement, _args, changes) =>
    changes.pipe(
      Stream.switchMap(({ tokens, mode }) =>
        Stream.fromEffect(
          Effect.scoped(
            Effect.gen(function* () {
              const view = code.ownerDocument.defaultView;
              if (view === null || tokens.length === 0) return;
              const registry = prefersRanges(mode, view)
                ? view.CSS.highlights
                : undefined;
              const fallbacks = new Map<Text, HTMLElement>();
              let customStyles: HTMLStyleElement | undefined;
              const groups = new Map<
                string,
                { readonly highlight: Highlight; readonly ranges: Range[] }
              >();
              yield* Effect.addFinalizer(() =>
                Effect.sync(() => {
                  customStyles?.remove();
                  for (const [node, overlay] of fallbacks) {
                    if (node.data === "") node.data = overlay.textContent ?? "";
                    overlay.remove();
                  }
                  for (const [name, { highlight, ranges }] of groups) {
                    for (const range of ranges) highlight.delete(range);
                    if (
                      highlight.size === 0 &&
                      registry?.get(name) === highlight
                    ) {
                      registry?.delete(name);
                    }
                  }
                }),
              );

              const frame = Effect.callback<undefined>((resume) => {
                const id = view.requestAnimationFrame(() => {
                  resume(Effect.succeed(undefined));
                });
                return Effect.sync(() => {
                  view.cancelAnimationFrame(id);
                });
              });
              yield* frame;
              const lines =
                code.querySelectorAll<HTMLElement>("[data-code-text]");
              for (let index = 0; index < lines.length; index++) {
                if (index > 0 && index % 100 === 0) yield* frame;
                const line = lines[index];
                if (line === undefined) continue;
                const text = line.firstChild;
                if (!(text instanceof view.Text)) continue;
                if (registry === undefined) {
                  drawFallbackTokens(text, tokens[index] ?? [], fallbacks);
                  continue;
                }
                for (const token of tokens[index] ?? []) {
                  const end = Math.min(token.end, text.length);
                  if (token.start < 0 || token.start >= end) continue;
                  const name = `astryx-code-${token.type}`;
                  let group = groups.get(name);
                  if (group === undefined) {
                    if (!isTokenType(token.type)) {
                      customStyles = addTokenStyle(
                        code.ownerDocument,
                        customStyles,
                        name,
                        token.type,
                      );
                    }
                    const highlight =
                      registry.get(name) ?? new view.Highlight();
                    registry.set(name, highlight);
                    group = { highlight, ranges: [] };
                    groups.set(name, group);
                  }
                  const range = code.ownerDocument.createRange();
                  range.setStart(text, token.start);
                  range.setEnd(text, end);
                  group.ranges.push(range);
                  group.highlight.add(range);
                }
              }
              return yield* Effect.never;
            }),
          ),
        ),
      ),
      Stream.runDrain,
      Effect.as(Component.noop),
    ),
);

const AsyncTokens = Html.component({
  name: "AstryxCodeTokens",
  props: TokenRequest,
  model: Schema.NullOr(TokenResult),
  message: TokenMessage,
  restore: false,
}).make({
  init: () => null,
  update: (_, { source, language, tokens }) => ({ source, language, tokens }),
  subscriptions: ({ props }) => [
    Subscription.make(
      "tokenize",
      [props.source, props.language] as const,
      ([source, language]) =>
        Stream.fromEffect(
          Effect.tryPromise((signal) =>
            tokenizeAsync(source, language, signal),
          ).pipe(
            Effect.orElseSucceed(() => []),
            Effect.map((tokens) =>
              TokenMessage.Tokenized({ source, language, tokens }),
            ),
          ),
        ),
    ),
  ],
  parts: (p, model) => ({
    tokens:
      model?.source === p.props.source && model.language === p.props.language
        ? model.tokens
        : [],
  }),
});

const DisclosureMessage = UiSchema.TaggedEnum({
  Toggled: { open: Schema.Boolean },
});

const CodeDisclosure = Html.component({
  name: "AstryxCodeDisclosure",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: DisclosureMessage,
  restore: false,
}).make({
  init: () => ({ open: true }),
  update: ($, { open }) => $.evolve({ open }),
  parts: (p, model) =>
    p.child(KitCollapsible.Collapsible, {
      props: { open: model.open, keepMounted: true },
      onEmit: {
        Toggled: ({ open }) => DisclosureMessage.Toggled({ open }),
        Settled: () => undefined,
      },
      parts: (parts) => ({ ...parts, open: model.open }),
    }),
});

type DisclosureParts = Component.Headless.Parts<typeof CodeDisclosure>;

/** Highlighted, read-only code with Astryx's look. Returns the `<pre>`'s builder. */
export const CodeBlock = <M, R = never>(
  h: Html.H<M>,
  props: CodeBlockProps<M, R>,
): ElementOf<M, "pre", R> => {
  const language = props.language ?? "plaintext";
  const size = props.size ?? "md";
  const container = props.container ?? "card";
  const isDiff = props.isDiff ?? false;
  const highlightMode = props.highlightMode ?? "spans";
  const useRanges =
    !isDiff &&
    typeof window !== "undefined" &&
    prefersRanges(highlightMode, window);
  const hasLineNumbers = props.hasLineNumbers ?? false;
  const start =
    props.startLineNumber !== undefined &&
    Number.isFinite(props.startLineNumber) &&
    props.startLineNumber > 1
      ? Math.floor(props.startLineNumber)
      : 1;
  const lines = codeLines(splitLines(props.code), isDiff, start);
  const tokenSource = isDiff
    ? lines
        .map((line) => (line.kind === "header" ? "" : line.content))
        .join("\n")
    : props.code;
  const highlighted = new Set(props.highlightLines);
  const languageName = typeof language === "string" ? language : language.name;
  const languageAttr =
    typeof language === "string"
      ? language
      : (language.identifiers[0] ?? language.name);
  const languageLabel =
    props.hasLanguageLabel === false
      ? undefined
      : isDiff
        ? languageName === "plaintext"
          ? "diff"
          : `${languageName} diff`
        : languageName === "plaintext"
          ? undefined
          : languageName;
  const showHeader = props.title !== undefined || languageLabel !== undefined;
  const sizeStyle = size === "sm" ? styles.sizeSm : styles.sizeMd;
  const digits = String(start + lines.length - 1).length;

  const copyStatus = props.copyStatus ?? "idle";
  const hasCopyButton = props.hasCopyButton ?? props.onCopyPress !== undefined;
  const copy =
    hasCopyButton &&
    withThemeProps(
      IconButton(h, {
        label: COPY_LABELS[copyStatus],
        icon: Icon(h, { icon: COPY_GLYPHS[copyStatus], size: "sm" }),
        variant: "ghost",
        size: "sm",
        xstyle: styles.copyButton,
        onPress: props.onCopyPress,
      }),
      "code-block-copy-button",
      {},
    );
  const hasControls = hasCopyButton || isRenderable(props.endContent);

  const div = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "div"), styled);
  const span = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "span"), styled);

  const drawCode = (tokenLines: readonly (readonly Token[])[]) => {
    const lineContent = (line: CodeLine, index: number) => {
      const code = span(styles.lineContent)
        .attr("dir", "auto")
        .children(
          ...(useRanges
            ? [
                h.span
                  .attr("data-code-text", "")
                  .children(line.content === "" ? "​" : line.content),
              ]
            : line.kind === "header"
              ? [line.content === "" ? "​" : line.content]
              : tokenSpans(h, line.content, tokenLines[index] ?? [])),
        );
      return line.glyph === undefined
        ? [code]
        : [
            span([
              styles.diffMarker,
              hasLineNumbers && styles.diffMarkerNumbered,
              line.kind === "added" && styles.diffMarkerAdded,
              line.kind === "removed" && styles.diffMarkerRemoved,
            ])
              .attr("data-diff-marker", "")
              .children(line.glyph === "" ? " " : line.glyph),
            code,
          ];
    };

    const rows = lines.map((line, index) =>
      div([
        styles.line,
        hasLineNumbers && styles.lineNumbered,
        isDiff && styles.lineDiff,
        isDiff && hasLineNumbers && styles.lineDiffNumbered,
        line.kind === "added" && styles.lineAdded,
        line.kind === "removed" && styles.lineRemoved,
        line.kind === "header" && styles.lineDiffHeader,
        highlighted.has(line.number) && styles.lineHighlighted,
      ])
        .attrs({ "data-line": String(line.number) })
        .attr("data-diff", line.kind === "context" ? undefined : line.kind)
        .children(...lineContent(line, index)),
    );
    const chunks =
      rows.length < 100
        ? rows
        : Array.from({ length: Math.ceil(rows.length / 20) }, (_, index) => {
            const group = rows.slice(index * 20, (index + 1) * 20);
            return div([
              props.isWrapped && styles.chunk,
              props.isWrapped && styles.chunkSize(group.length),
            ]).children(group);
          });
    const code = withStyleX(elementOf(h, "code"), [
      styles.code,
      sizeStyle,
      props.isWrapped === true && styles.codeWrapped,
      hasLineNumbers && styles.codeNumbered,
      hasLineNumbers && dynamicStyles.gutterWidth(digits),
      useRanges && rangeStyles.code,
    ]).children(chunks);
    return useRanges
      ? code.onMount(
          ApplyTokenRanges({
            source: tokenSource,
            tokens: tokenLines,
            mode: highlightMode,
          }),
        )
      : code;
  };
  const code =
    props.key !== undefined &&
    typeof language === "string" &&
    tokenSource.length > SYNC_TOKENIZE_THRESHOLD
      ? AsyncTokens(h, {
          key: props.key,
          props: { source: tokenSource, language },
          view: ({ tokens }) => drawCode(tokens),
        })
      : drawCode(tokenize(tokenSource, language));

  const syntaxColors =
    props.syntaxTheme === undefined ? {} : syntaxThemeStyle(props.syntaxTheme);
  const maxHeight = cssSize(props.maxHeight);
  const viewport = withStyleX(
    elementOf(h, "div"),
    [
      styles.viewport,
      focusOutlineStyles.focusVisible,
      styles.viewportFocusRingInset,
      scrollEdgeFade,
    ],
    { overflow: "auto", ...(maxHeight === undefined ? {} : { maxHeight }) },
  )
    .attr("role", "group")
    .attr("aria-label", languageLabel ?? "Code")
    .attr("dir", "ltr")
    .children(
      div([
        styles.codeWrapper,
        showHeader && !hasLineNumbers && styles.codeWrapperCompact,
      ]).children(code),
    );

  const header = (disclosure?: DisclosureParts) =>
    withThemeProps(
      div([
        styles.headerRow,
        hasLineNumbers ? styles.headerWithDivider : styles.headerCompact,
      ]),
      "code-block-header",
      { size, language: languageAttr, container },
    ).children(
      (disclosure === undefined
        ? div(styles.header)
        : disclosure
            .trigger(
              withStyleX(elementOf(h, "button"), [
                styles.header,
                styles.collapseTrigger,
                focusOutlineStyles.focusVisible,
              ]),
            )
            .attr(
              "aria-label",
              !props.title?.trim() && !languageLabel ? "Code" : undefined,
            )
      ).children(
        withThemeProps(span(styles.headerTitle), "code-block-title", {
          size,
          language: languageAttr,
        }).children(
          disclosure !== undefined &&
            span(styles.collapseChevron).children(
              Icon(h, {
                icon: "chevronRight",
                size: "xsm",
                color: "inherit",
                xstyle: disclosure.open ? styles.chevronExpanded : undefined,
              }),
            ),
          props.title,
          // A separate dash span preserves Astryx’s label alignment.
          props.title !== undefined &&
            languageLabel !== undefined &&
            elementOf(h, "span").children(" — "),
          languageLabel,
        ),
      ),
      hasControls &&
        div(styles.headerControls).children(props.endContent, copy),
    );

  const canCollapse =
    showHeader &&
    props.isCollapsible === true &&
    lines.length >= (props.collapsibleThreshold ?? 10);
  return withStyleX(
    withThemeProps(elementOf(h, "pre"), "code-block", {
      size,
      language: languageAttr,
      container,
    }),
    [
      styles.root,
      hasControls && !showHeader && styles.rootCorner,
      dynamicStyles.width(props.width ?? "fit-content"),
      containerStyles[container],
      props.xstyle,
    ],
    {
      ...syntaxColors,
      ...(container === "section" && {
        "--color-syntax-background": undefined,
      }),
    },
  )
    .attr("data-astryx-syntax-theme", props.syntaxTheme?.name)
    .children(
      canCollapse
        ? CodeDisclosure<M, R>(h, {
            key: props.key,
            view: (disclosure) =>
              div(styles.disclosure).children(
                header(disclosure),
                disclosure.panel(viewport),
              ),
          })
        : [showHeader && header(), viewport],
      hasControls &&
        !showHeader &&
        div([
          styles.cornerCluster,
          size === "sm" ? styles.cornerClusterSm : styles.cornerClusterMd,
        ]).children(props.endContent, copy),
      hasCopyButton &&
        Announcement(h, {
          message: copyStatus === "idle" ? undefined : COPY_LABELS[copyStatus],
          occasion: props.copyAnnouncementKey,
        }),
    );
};
