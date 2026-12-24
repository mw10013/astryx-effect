// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `CodeBlock`, ported from Astryx 0.7.35 `CodeBlock/CodeBlock.tsx`
 * to an Effect UI view function: a `<pre>` with an optional header (title and
 * language), the code in a scrolling viewport, and Copy. Highlighting is
 * Astryx's own: `tokenize` from `@astryxdesign/core/CodeBlock` with its
 * built-in grammars, or a language value such as
 * `@astryxdesign/core/CodeBlock/languages/graphql`. The tokens are spans, as
 * Astryx's `highlightMode="spans"` draws them, so the highlighted code is in
 * the server-rendered HTML. The styles are copied, since Astryx keeps them
 * private.
 *
 * Copy is the caller's, as a kit component's state is: `onCopyPress` is the
 * message it sends, the caller answers with `$.run(CopyCode.make({ code }))`
 * mapped to its own message, and stores the status the Command streams in
 * `copyStatus`.
 *
 * Left out: `highlightMode`'s CSS Custom Highlight ranges (always spans); the
 * asynchronous tokenizing of long code (always synchronous); the
 * `content-visibility` chunks of a code over 100 lines; collapsing; the
 * viewport's measured tab stop (a browser that makes scrollers focusable
 * still reaches it, with Astryx's ring); Copy's "Copy
 * code" tooltip and its screen reader announcement; the syntax fallback
 * colors Astryx injects when a theme sets none.
 */

import { type CodeLanguage, tokenize } from "@astryxdesign/core/CodeBlock";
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
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  elementOf,
  type ElementOf,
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

const isTokenType = (type: string): type is keyof typeof tokenStyles =>
  Object.hasOwn(tokenStyles, type);

export type CodeBlockSize = "sm" | "md";
export type CodeBlockContainer = "card" | "section";

/** What Copy shows: its copy glyph, the check after a copy, or the cross after a failed one. */
export type CodeBlockCopyStatus = "idle" | "copied" | "failed";

export interface CodeBlockProps<M> {
  readonly code: string;
  /** A built-in identifier such as `typescript`, or a language value. `plaintext` by default. */
  readonly language?: string | CodeLanguage | undefined;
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
  /** The caller's controls, before Copy. */
  readonly endContent?: View.Content<M> | View.Children<M, never> | undefined;
  /** Wraps long lines instead of scrolling them. */
  readonly isWrapped?: boolean | undefined;
  /** The viewport's maximum height, past which it scrolls; a number is pixels. */
  readonly maxHeight?: number | string | undefined;
  readonly size?: CodeBlockSize | undefined;
  /** Any CSS width, `fit-content` by default. */
  readonly width?: string | undefined;
  /** `card` by default, bordered; `section` blends into its surface. */
  readonly container?: CodeBlockContainer | undefined;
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
  syntaxTheme: {
    rule: "react-runtime",
    reason:
      "Astryx's `SyntaxTheme` provider; a theme sets the `--color-syntax-*` tokens.",
  },
  highlightMode: {
    rule: "out-of-scope",
    reason:
      "The tokens are always spans, so they are in the server-rendered HTML.",
  },
  isCollapsible: {
    rule: "out-of-scope",
    reason: "The header toggle that collapses the code, with its own state.",
  },
  collapsibleThreshold: {
    rule: "out-of-scope",
    reason: "Belongs to `isCollapsible`.",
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

const isChildren = <M>(
  content: View.Content<M> | View.Children<M, never>,
): content is View.Children<M, never> => Array.isArray(content);

const childrenOf = <M>(
  content: View.Content<M> | View.Children<M, never> | undefined,
): View.Children<M, never> =>
  content === undefined ? [] : isChildren(content) ? content : [content];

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

/** Highlighted, read-only code with Astryx's look. Returns the `<pre>`'s builder. */
export const CodeBlock = <M>(
  h: Html.H<M>,
  props: CodeBlockProps<M>,
): ElementOf<M, "pre"> => {
  const language = props.language ?? "plaintext";
  const size = props.size ?? "md";
  const container = props.container ?? "card";
  const isDiff = props.isDiff ?? false;
  const hasLineNumbers = props.hasLineNumbers ?? false;
  const start =
    props.startLineNumber !== undefined &&
    Number.isFinite(props.startLineNumber) &&
    props.startLineNumber > 1
      ? Math.floor(props.startLineNumber)
      : 1;
  const lines = codeLines(splitLines(props.code), isDiff, start);
  const tokenLines = tokenize(
    isDiff
      ? lines
          .map((line) => (line.kind === "header" ? "" : line.content))
          .join("\n")
      : props.code,
    language,
  );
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
  const end = childrenOf(props.endContent);
  const hasCopyButton = props.hasCopyButton ?? props.onCopyPress !== undefined;
  const controls: View.Children<M, never> = [
    ...end,
    ...(hasCopyButton
      ? [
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
          ),
        ]
      : []),
  ];
  const hasControls = controls.length > 0;

  const div = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "div"), styled);
  const span = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "span"), styled);

  const lineContent = (line: CodeLine, index: number) => {
    const code = span(styles.lineContent)
      .attr("dir", "auto")
      .children(
        ...(line.kind === "header"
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

  const code = withStyleX(elementOf(h, "code"), [
    styles.code,
    sizeStyle,
    props.isWrapped === true && styles.codeWrapped,
    hasLineNumbers && styles.codeNumbered,
    hasLineNumbers && dynamicStyles.gutterWidth(digits),
  ]).children(
    ...lines.map((line, index) =>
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
    ),
  );

  const maxHeight =
    typeof props.maxHeight === "number"
      ? `${String(props.maxHeight)}px`
      : props.maxHeight;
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

  const header = withThemeProps(
    div([
      styles.headerRow,
      hasLineNumbers ? styles.headerWithDivider : styles.headerCompact,
    ]),
    "code-block-header",
    { size, language: languageAttr, container },
  ).children(
    div(styles.header).children(
      withThemeProps(span(styles.headerTitle), "code-block-title", {
        size,
        language: languageAttr,
      }).children(
        // Astryx draws the title, the dash and the language as three text
        // nodes, each laid out from a whole layout unit. A view merges
        // adjacent text, so the dash is a span of its own, which starts the
        // language where Astryx's starts and draws its glyphs alike.
        props.title,
        props.title !== undefined &&
          languageLabel !== undefined &&
          elementOf(h, "span").children(" — "),
        languageLabel,
      ),
    ),
    hasControls && div(styles.headerControls).children(...controls),
  );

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
  ).children(
    showHeader && header,
    viewport,
    hasControls &&
      !showHeader &&
      div([
        styles.cornerCluster,
        size === "sm" ? styles.cornerClusterSm : styles.cornerClusterMd,
      ]).children(...controls),
  );
};
