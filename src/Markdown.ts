// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Markdown`: the look of Astryx 0.7.35 `Markdown/Markdown.tsx` on
 * the parser and views of `effect/ui/html/Markdown`. The styles are copied,
 * since Astryx keeps them private.
 *
 * What is Markdown, and what is safe in it, is the kit's. Its lenient parser
 * reads GitHub's tables, task lists, strikethrough and bare URLs, draws raw
 * HTML as the text it is, and drops a link or an image whose URL is not
 * relative, `http`, `https`, `mailto` or `tel`, keeping its text. Its islands,
 * `::Name`, `:::Name` and `:Name[label]`, are where Astryx takes `plugins`.
 *
 * The source is parsed each time the view draws. Wrap a long one in `h.lazy`,
 * or pass a document parsed ahead, such as one the kit's `MarkdownVite`
 * compiled.
 *
 * With `isStreaming` set to either value, the text grows steadily towards the
 * source and its newest words fade in, as Astryx's do; turning it off draws
 * the rest at once. Leave it out for a source that never streams.
 *
 * A table is drawn with `Table.ts`'s styles, not its `Table`, whose columns
 * have fixed widths. A task's checkbox is disabled, as the kit's own view
 * draws it, where Astryx's is read-only and takes focus.
 *
 * Left out: collapsing a long code block, which the `CodeBlock` port leaves
 * out; math, which the kit's parser does not read.
 */

import type { CodeLanguage } from "@astryxdesign/core/CodeBlock";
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
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as KitMarkdown from "effect/ui/html/Markdown";
import * as MarkdownParser from "effect/ui/html/MarkdownParser";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Blockquote } from "./Blockquote.ts";
import { CheckboxIndicator } from "./CheckboxInput.ts";
import { Code } from "./Code.ts";
import { CodeBlock, CopyCode } from "./CodeBlock.ts";
import { type HeadingLevel, LEVEL_TO_TAG } from "./Heading.ts";
import {
  cssSize,
  elementOf,
  type ElementOf,
  type OmittedProps,
  relFor,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { itemRow } from "./Item.ts";
import { listElement } from "./List.ts";
import {
  markdownCitation,
  type MarkdownCitationProps,
  type MarkdownSource,
} from "./markdownCitation.ts";
import {
  blocksDirection,
  inlineContent,
  inlineDirection,
  inlineText,
  isTaskList,
  markdownPlaces,
} from "./markdownPlaces.ts";
import {
  closeUnfinished,
  fadeNewWords,
  RevealedSource,
} from "./markdownStreaming.ts";
import { scrollEdgeFade } from "./scrollEdgeFade.ts";
import {
  cellDensityStyles,
  dividerColumnStyles,
  dividerRowStyles,
  headerDensityStyles,
  headerStyles,
  tableStyles,
} from "./Table.ts";
import { tableRowMarker } from "./tableRowMarker.stylex";
import { truncatedTextStyles } from "./textDirection.ts";

export type { CodeLanguage } from "@astryxdesign/core/CodeBlock";
export type {
  MarkdownCitationProps,
  MarkdownSource,
} from "./markdownCitation.ts";

export type MarkdownDisplay = "block" | "inline";
export type MarkdownDensity = "default" | "compact";
export type MarkdownCitationStyle = "label" | "number";
export type MarkdownContentAlign = "start" | "center";

// Copied from Astryx 0.7.35 `Markdown/Markdown.tsx`.
const styles = stylex.create({
  root: {
    fontFamily: typographyVars["--font-family-body"],
    color: colorVars["--color-text-primary"],
    lineHeight: typeScaleVars["--text-body-leading"],
    fontSize: typeScaleVars["--text-body-size"],
    width: "100%",
    maxWidth: "100%",
    minWidth: 0,
    overflowWrap: "break-word",
  },
  inlineRoot: {
    display: "inline",
    width: "auto",
    maxWidth: "none",
    fontFamily: "inherit",
    color: "inherit",
    lineHeight: "inherit",
    fontSize: "inherit",
  },
  // Not Astryx's: holds several nodes where Astryx has a fragment.
  fragment: {
    display: "contents",
  },
  headingBase: {
    fontFamily: typographyVars["--font-family-heading"],
    color: colorVars["--color-text-primary"],
  },
  centered: {
    marginInline: "auto",
  },
  noMarginBlockStart: {
    marginBlockStart: 0,
  },
  noMarginBlockEnd: {
    marginBlockEnd: 0,
  },
  codeBlockWrapper: {
    maxWidth: "100%",
  },
  tableWrapper: {
    maxWidth: "100%",
    "--container-padding-inline-start": "0px",
    "--container-padding-inline-end": "0px",
    "--container-padding-block-start": "0px",
    "--container-padding-block-end": "0px",
  },
  hr: {
    borderWidth: 0,
    borderTopWidth: borderVars["--border-width"],
    borderTopStyle: "solid",
    borderTopColor: colorVars["--color-border"],
  },
  image: {
    maxWidth: "100%",
    borderRadius: radiusVars["--radius-element"],
  },
  bold: {
    fontWeight: fontWeightVars["--font-weight-semibold"],
  },
  strikethrough: {
    color: colorVars["--color-text-secondary"],
  },
  link: {
    color: colorVars["--color-text-accent"],
    textDecoration: "underline",
  },
});

// Copied from Astryx 0.7.35 `Markdown/Markdown.tsx`.
const headingStyles = stylex.create({
  1: {
    fontSize: typeScaleVars["--text-heading-1-size"],
    fontWeight: typeScaleVars["--text-heading-1-weight"],
    lineHeight: typeScaleVars["--text-heading-1-leading"],
  },
  2: {
    fontSize: typeScaleVars["--text-heading-2-size"],
    fontWeight: typeScaleVars["--text-heading-2-weight"],
    lineHeight: typeScaleVars["--text-heading-2-leading"],
  },
  3: {
    fontSize: typeScaleVars["--text-heading-3-size"],
    fontWeight: typeScaleVars["--text-heading-3-weight"],
    lineHeight: typeScaleVars["--text-heading-3-leading"],
  },
  4: {
    fontSize: typeScaleVars["--text-heading-4-size"],
    fontWeight: typeScaleVars["--text-heading-4-weight"],
    lineHeight: typeScaleVars["--text-heading-4-leading"],
  },
  5: {
    fontSize: typeScaleVars["--text-heading-5-size"],
    fontWeight: typeScaleVars["--text-heading-5-weight"],
    lineHeight: typeScaleVars["--text-heading-5-leading"],
  },
  6: {
    fontSize: typeScaleVars["--text-heading-6-size"],
    fontWeight: typeScaleVars["--text-heading-6-weight"],
    lineHeight: typeScaleVars["--text-heading-6-leading"],
  },
});

// Copied from Astryx 0.7.35 `Markdown/Markdown.tsx`: its `spacing*` styles, by
// density, with the kinds of block that share one merged.
const spacingStyles = {
  default: stylex.create({
    majorHeading: {
      marginBlockStart: spacingVars["--spacing-6"],
      marginBlockEnd: spacingVars["--spacing-3"],
    },
    minorHeading: {
      marginBlockStart: spacingVars["--spacing-4"],
      marginBlockEnd: spacingVars["--spacing-2"],
    },
    prose: {
      marginBlockStart: spacingVars["--spacing-3"],
      marginBlockEnd: spacingVars["--spacing-3"],
    },
    image: {
      marginBlockStart: spacingVars["--spacing-3"],
      marginBlockEnd: spacingVars["--spacing-3"],
    },
    panel: {
      marginBlockStart: spacingVars["--spacing-4"],
      marginBlockEnd: spacingVars["--spacing-4"],
    },
    hr: {
      marginBlockStart: spacingVars["--spacing-6"],
      marginBlockEnd: spacingVars["--spacing-6"],
    },
  }),
  compact: stylex.create({
    majorHeading: {
      marginBlockStart: spacingVars["--spacing-4"],
      marginBlockEnd: spacingVars["--spacing-2"],
    },
    minorHeading: {
      marginBlockStart: spacingVars["--spacing-3"],
      marginBlockEnd: spacingVars["--spacing-1"],
    },
    prose: {
      marginBlockStart: spacingVars["--spacing-1"],
      marginBlockEnd: spacingVars["--spacing-1"],
    },
    image: {
      marginBlockStart: spacingVars["--spacing-2"],
      marginBlockEnd: spacingVars["--spacing-2"],
    },
    panel: {
      marginBlockStart: spacingVars["--spacing-2"],
      marginBlockEnd: spacingVars["--spacing-2"],
    },
    hr: {
      marginBlockStart: spacingVars["--spacing-3"],
      marginBlockEnd: spacingVars["--spacing-3"],
    },
  }),
};

// Copied from Astryx 0.7.35 `Markdown/Markdown.tsx`.
const dynamicStyles = stylex.create({
  proseWidth: (maxWidth: string) => ({ maxWidth }),
  blockWidth: (minWidth: string) => ({ minWidth: `min(${minWidth}, 100%)` }),
  cellMinWidth: (minWidth: string) => ({ minWidth }),
});

// Copied from Astryx 0.7.35 `Markdown/Markdown.tsx`.
const cellStyles = stylex.create({
  body: {
    boxSizing: "content-box",
    overflow: "visible",
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-2"],
  },
  header: {
    boxSizing: "content-box",
    overflow: "visible",
    overflowWrap: "break-word",
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-2"],
    textOverflow: "clip",
    whiteSpace: "normal",
  },
  Center: { textAlign: "center" },
  Right: { textAlign: "end" },
  code: {
    overflowWrap: "break-word",
    "--_astryx-text-overflow-wrap": "break-word",
  },
});

// Copied from Astryx 0.7.35 `Markdown/Markdown.tsx`, and from
// `Table/BaseTable.tsx`, `Table/Table.tsx` and `Table/table.stylex.ts` what
// `Table.ts` does not export: a table its columns' content sizes.
const markdownTableStyles = stylex.create({
  outerEdge: {
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderColor: colorVars["--color-border"],
  },
  autoLayout: {
    tableLayout: "auto",
    wordBreak: "normal",
    "--_table-cell-word-break": "normal",
    "--_table-header-white-space": "nowrap",
  },
  scroller: {
    overflowX: "auto",
    WebkitOverflowScrolling: "touch",
    overscrollBehaviorX: "auto",
  },
  scrollerFocus: {
    outlineOffset: {
      default: null,
      ":focus-visible": `calc(-1 * (${focusVars["--focus-outline-width"]} + ${borderVars["--border-width"]}))`,
    },
  },
  wrappingCell: {
    overflowWrap: "break-word",
    wordBreak: "var(--_table-cell-word-break, normal)",
  },
});

const MARKER_DOT_SIZE = 6;

// Copied from Astryx 0.7.35 `List/ListItem.tsx`, and `noInlineClip` from
// `List/List.tsx`: the markers of its `ListMarkerScope`, which only Markdown
// sets.
const listStyles = stylex.create({
  noInlineClip: {
    overflowX: "visible",
  },
  row: {
    "--_item-inset-inline": "0px",
  },
  countedRow: {
    counterIncrement: "astryx-list",
  },
  numberedRow: {
    display: {
      default: "flex",
      "@supports (grid-template-columns: subgrid)": "grid",
    },
    gridTemplateColumns: "subgrid",
    gridColumn: "1 / -1",
  },
  shapeMarker: {
    alignSelf: "baseline",
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: spacingVars["--spacing-4"],
    marginTop: `calc((1em * ${typeScaleVars["--text-body-leading"]} - ${String(MARKER_DOT_SIZE)}px) / 2)`,
  },
  disc: {
    width: MARKER_DOT_SIZE,
    height: MARKER_DOT_SIZE,
    borderRadius: "50%",
    backgroundColor: colorVars["--color-text-primary"],
  },
  circle: {
    width: MARKER_DOT_SIZE,
    height: MARKER_DOT_SIZE,
    borderRadius: "50%",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colorVars["--color-text-primary"],
    backgroundColor: "transparent",
  },
  square: {
    width: MARKER_DOT_SIZE,
    height: MARKER_DOT_SIZE,
    backgroundColor: colorVars["--color-text-primary"],
  },
  numberMarker: {
    alignSelf: "baseline",
    display: "flex",
    justifyContent: "flex-end",
    flexShrink: 0,
    color: colorVars["--color-text-primary"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    fontVariantNumeric: "tabular-nums",
    minWidth: spacingVars["--spacing-4"],
    width: spacingVars["--spacing-4"],
    whiteSpace: "nowrap",
    "::before": {
      flexShrink: 0,
    },
  },
  decimal: {
    "::before": {
      content: 'counter(astryx-list) "."',
    },
  },
  lowerAlpha: {
    "::before": {
      content: 'counter(astryx-list, lower-alpha) "."',
    },
  },
  lowerRoman: {
    "::before": {
      content: 'counter(astryx-list, lower-roman) "."',
    },
  },
  taskMarker: {
    alignSelf: "flex-start",
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    height: `calc(1em * ${typeScaleVars["--text-body-leading"]})`,
  },
});

const BULLETS = [listStyles.disc, listStyles.circle, listStyles.square];
const NUMBERS = [
  listStyles.decimal,
  listStyles.lowerAlpha,
  listStyles.lowerRoman,
];

type Content<M, R> = KitMarkdown.InlineContent<M, R>;

/** Draws one part of the document in place of Astryx's look. */
type Renderer<M, R, P> = (h: Html.H<M>, props: P) => View.Content<M, R>;
type Container<M, R, P> = (
  h: Html.H<M>,
  props: P,
  content: Content<M, R>,
) => View.Content<M, R>;

type Wrapper<M, R> = (
  h: Html.H<M>,
  content: Content<M, R>,
) => View.Content<M, R>;

/** Astryx's `components`, each a view function that takes its children last. */
export interface MarkdownComponents<M, R = never> {
  /** A fenced block; `language` is its first word's leading letters. */
  readonly code?:
    | Renderer<
        M,
        R,
        { readonly code: string; readonly language: string | undefined }
      >
    | undefined;
  readonly inlineCode?: Renderer<M, R, { readonly code: string }> | undefined;
  readonly citation?: Renderer<M, R, MarkdownCitationProps<M, R>> | undefined;
  readonly link?: Container<M, R, { readonly href: string }> | undefined;
  /** `id` is set on the document's own headings, not one in a quote or a list. */
  readonly heading?:
    | Container<
        M,
        R,
        { readonly level: HeadingLevel; readonly id: string | undefined }
      >
    | undefined;
  readonly paragraph?: Wrapper<M, R> | undefined;
  readonly image?:
    | Renderer<M, R, { readonly src: string; readonly alt: string }>
    | undefined;
  readonly blockquote?: Wrapper<M, R> | undefined;
  readonly hr?: ((h: Html.H<M>) => View.Content<M, R>) | undefined;
}

/** Draws what `pattern` matches in the document's text. */
export interface MarkdownInlinePlugin<M, R = never> {
  /** A regular expression with the global flag; code is not matched. */
  readonly pattern: RegExp;
  /** Where the match ends, or `false` to leave it as text. */
  readonly getEndIndex?:
    | ((text: string, match: RegExpExecArray) => number | false)
    | undefined;
  readonly render: (
    h: Html.H<M>,
    match: RegExpExecArray,
  ) => View.Content<M, R> | string;
}

/** A kit island, made with `markdownIsland`. */
export interface MarkdownIsland<M, R = never> {
  readonly attributes: KitMarkdown.IslandDefinition;
  readonly view: KitMarkdown.IslandView<M, R>;
}

/**
 * An island whose attributes `attributes` decodes for its `view`. The view's
 * last argument counts the islands of its name, for a child component's key.
 */
export const markdownIsland = <
  D extends KitMarkdown.IslandDefinition,
  M,
  R = never,
>(
  attributes: D,
  view: (
    h: Html.H<M>,
    attributes: D["Type"],
    content: Content<M, R>,
    occurrenceIndex: number,
  ) => View.Content<M, R>,
): MarkdownIsland<M, R> => {
  const { Island } = KitMarkdown.islandsFor<
    { readonly Island: D },
    M,
    { readonly Island: typeof view }
  >({ Island: attributes }, { Island: view });
  return { attributes, view: Island };
};

export interface MarkdownProps<M, R = never> {
  /** The Markdown source, or a document the kit already parsed. */
  readonly children: string | KitMarkdown.Document;
  /** Tells apart several documents in one view that hold code or stream. */
  readonly key?: string | undefined;
  /**
   * `inline` draws every block's text in one `<span>`, in the type around it;
   * `block` by default.
   */
  readonly display?: MarkdownDisplay | undefined;
  readonly density?: MarkdownDensity | undefined;
  /** The level a `#` draws as; deeper ones follow, down to 6. 1 by default. */
  readonly headingLevelStart?: HeadingLevel | undefined;
  /** Whether the source is still growing. Set it from the start of a stream. */
  readonly isStreaming?: boolean | undefined;
  /**
   * The message a pressed link sends, which keeps the browser from following
   * it; `undefined` follows it.
   */
  readonly onLinkClick?:
    | ((href: string, click: Html.ClickPayload) => M | undefined)
    | undefined;
  /** What `[id]` and `【id】` in the text cite, by `id`. */
  readonly sources?: Readonly<Record<string, MarkdownSource<M, R>>> | undefined;
  /** `label` by default, the source's title; `number` draws a small count. */
  readonly citationStyle?: MarkdownCitationStyle | undefined;
  /**
   * The widest a line of prose gets, 680 pixels by default. Code and tables
   * are at least this wide and grow to the container. An empty string or 0
   * sets no limit.
   */
  readonly contentWidth?: number | string | undefined;
  /** Where content narrower than its container sits; `start` by default. */
  readonly contentAlign?: MarkdownContentAlign | undefined;
  readonly components?: MarkdownComponents<M, R> | undefined;
  readonly inlinePlugins?: readonly MarkdownInlinePlugin<M, R>[] | undefined;
  /** The kit's block islands, `::Name{k="v"}` and `:::Name`, by name. */
  readonly islands?: Readonly<Record<string, MarkdownIsland<M, R>>> | undefined;
  /** The kit's islands within a line, `:Name[label]{k="v"}`, by name. */
  readonly inlineIslands?:
    | Readonly<Record<string, MarkdownIsland<M, R>>>
    | undefined;
  /** Languages a fence may name besides `CodeBlock`'s own; a later one wins. */
  readonly codeLanguages?: readonly CodeLanguage[] | undefined;
  /** StyleX styles merged after the root's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const MarkdownOmittedProps = {
  className: sharedOmissions.className,
  style: sharedOmissions.style,
  plugins: {
    rule: "kit-owns-it",
    reason:
      "Extensions of Astryx's own parser; the kit parser's are `islands` and `inlineIslands`.",
  },
  autolink: {
    rule: "kit-owns-it",
    reason: "The kit's parser always links bare URLs, as `gfm` does.",
  },
} satisfies OmittedProps;

const CopyStatus = Schema.Literals(["idle", "copied", "failed"]);

const CodeMessage = UiSchema.TaggedEnum({
  PressedCopy: {},
  ChangedCopyStatus: { status: CopyStatus },
});

const isCodeLanguage = (value: unknown): value is CodeLanguage =>
  typeof value === "object" && value !== null && "identifiers" in value;

/** A fenced block's `CodeBlock`, with the status of its Copy. */
const CopyableCode = Html.component({
  name: "AstryxMarkdownCode",
  props: Schema.Struct({
    code: Schema.String,
    language: Schema.Union([Schema.String, Schema.declare(isCodeLanguage)]),
    isDiff: Schema.Boolean,
    minWidth: Schema.UndefinedOr(Schema.String),
    isCentered: Schema.Boolean,
  }),
  model: Schema.Struct({ copyStatus: CopyStatus }),
  message: CodeMessage,
  restore: false,
}).make({
  init: () => ({ copyStatus: "idle" as const }),
  update: {
    PressedCopy: ($) =>
      $.run(
        CopyCode.make({ code: $.props.code }).pipe(
          Command.map((status) => CodeMessage.ChangedCopyStatus({ status })),
        ),
      ),
    ChangedCopyStatus: ($, { status }) => $.evolve({ copyStatus: status }),
  },
  view: (h, { copyStatus }) => {
    const { code, language, isDiff, minWidth, isCentered } = h.props;
    return CodeBlock(h, {
      code,
      language,
      isDiff,
      isWrapped: true,
      onCopyPress: CodeMessage.PressedCopy(),
      copyStatus,
      xstyle: [
        minWidth !== undefined && dynamicStyles.blockWidth(minWidth),
        isCentered && styles.centered,
      ] as stylex.StyleXStyles,
    });
  },
});

/** Astryx's `parseFenceLanguage`: `diff-<lang>` is a diff over `<lang>`. */
const fenceLanguage = (
  info: string | undefined,
  languages: readonly CodeLanguage[],
) => {
  const isDiff = info === "diff" || info?.startsWith("diff-") === true;
  const word =
    /^\w+/u.exec(isDiff ? info.slice("diff-".length) : (info ?? ""))?.[0] ??
    "plaintext";
  return {
    isDiff,
    language:
      languages.findLast(({ identifiers }) => identifiers.includes(word)) ??
      word,
  };
};

/** Astryx's `applyInlinePlugins`: the first match of the text left wins. */
const pluginMatches = <M, R>(
  text: string,
  plugins: readonly MarkdownInlinePlugin<M, R>[],
) => {
  const matches = plugins
    .flatMap((plugin) =>
      [...text.matchAll(plugin.pattern)].flatMap((match) => {
        const end =
          plugin.getEndIndex === undefined
            ? match.index + match[0].length
            : plugin.getEndIndex(text, match);
        return end === false || end <= match.index
          ? []
          : [{ start: match.index, end, match, plugin }];
      }),
    )
    .toSorted((a, b) => a.start - b.start);
  let end = 0;
  return matches.filter((match) => {
    if (match.start < end) return false;
    ({ end } = match);
    return true;
  });
};

const CITED = /\[(?<square>[^[\]]+)\]|【(?<lenticular>[^【】]+)】/gu;

/** The views that draw one document in Astryx's look. */
const documentViews = <M, R>(
  h: Html.H<M>,
  document: KitMarkdown.Document,
  props: MarkdownProps<M, R>,
  isFading: boolean,
) => {
  const places = markdownPlaces(document);
  const { components = {}, sources = {}, inlinePlugins = [] } = props;
  const density = props.density ?? "default";
  const spacing = spacingStyles[density];
  const isCentered = props.contentAlign === "center";
  const contentWidth = cssSize(props.contentWidth ?? 680);
  const maxWidth =
    contentWidth === "" || contentWidth === "0px" ? undefined : contentWidth;
  const proseStyles = [
    maxWidth !== undefined && dynamicStyles.proseWidth(maxWidth),
    isCentered && styles.centered,
  ];
  const edgeStyles = (block: KitMarkdown.Block) => {
    const edges = places.edges.get(block);
    return [
      edges?.isFirst === true && styles.noMarginBlockStart,
      edges?.isLast === true && styles.noMarginBlockEnd,
    ];
  };
  const div = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "div"), styled);
  const span = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "span"), styled);

  // The kit's walk visits text in reading order, which both of these count.
  let offset = 0;
  const cited = new Map<string, number>();
  const bareContent = new Map<KitMarkdown.Paragraph, Content<M, R>>();

  const plainText = (text: string) => {
    const start = offset;
    offset += text.length;
    return isFading ? fadeNewWords(h, text, start, places.length) : text;
  };
  const pluginText = (text: string): Content<M, R> => {
    const drawn: (View.Content<M, R> | string)[] = [];
    let from = 0;
    for (const { start, end, match, plugin } of pluginMatches(
      text,
      inlinePlugins,
    )) {
      if (start > from) drawn.push(plainText(text.slice(from, start)));
      drawn.push(plugin.render(h, match));
      offset += end - start;
      from = end;
    }
    if (from < text.length) drawn.push(plainText(text.slice(from)));
    return drawn;
  };
  const citation = (id: string, source: MarkdownSource<M, R>) => {
    const number = cited.get(id) ?? cited.size + 1;
    cited.set(id, number);
    const citationProps = {
      source: { ...source, title: source.title ?? id },
      number,
      variant: props.citationStyle ?? "label",
    } as const;
    return (
      components.citation?.(h, citationProps) ??
      markdownCitation(h, citationProps)
    );
  };
  const citedText = (text: string): Content<M, R> => {
    const drawn: (View.Content<M, R> | string)[] = [];
    let from = 0;
    for (const match of text.matchAll(CITED)) {
      const id = match.groups?.square ?? match.groups?.lenticular ?? "";
      const source = Object.hasOwn(sources, id) ? sources[id] : undefined;
      if (source === undefined) continue;
      if (match.index > from)
        drawn.push(...pluginText(text.slice(from, match.index)));
      drawn.push(citation(id, source));
      offset += match[0].length;
      from = match.index + match[0].length;
    }
    if (from < text.length) drawn.push(...pluginText(text.slice(from)));
    return drawn;
  };

  const checkbox = (item: KitMarkdown.ListItem, isChecked: boolean) =>
    elementOf(h, "span")
      .attr("role", "checkbox")
      .attr("aria-checked", isChecked ? "true" : "false")
      .attr("aria-disabled", "true")
      .attr(
        "aria-label",
        inlineText(
          item.blocks.find((block) => block._tag === "Paragraph")?.content ??
            [],
        ) || "Task",
      )
      .children(
        CheckboxIndicator(h, {
          state: isChecked ? "checked" : "unchecked",
          size: "sm",
        }),
      );

  const views: KitMarkdown.Views<M, R> = {
    Text: (_h, text) => {
      const drawn = places.linked.has(text)
        ? pluginText(text.value)
        : citedText(text.value);
      const [only] = drawn;
      return drawn.length === 1 && only !== undefined
        ? only
        : h.span.children(drawn);
    },
    InlineCode: (_h, code) => {
      offset += code.value.length;
      return (
        components.inlineCode?.(h, { code: code.value }) ??
        Code(h, {
          xstyle: places.codeInTables.has(code) ? cellStyles.code : undefined,
        }).children(code.value)
      );
    },
    HardBreak: () => h.br,
    Emphasis: (_h, _emphasis, content) => h.em.children(content),
    Strong: (_h, _strong, content) =>
      withStyleX(elementOf(h, "strong"), styles.bold).children(content),
    Strikethrough: (_h, _strikethrough, content) =>
      withStyleX(elementOf(h, "del"), styles.strikethrough).children(content),
    Link: (_h, { url, title }, content) => {
      if (components.link !== undefined)
        return components.link(h, { href: url }, content);
      const target = /^https?:\/\//iu.test(url) ? "_blank" : undefined;
      const link = withStyleX(elementOf(h, "a"), styles.link)
        .attr("href", url)
        .attr("title", Option.getOrUndefined(title))
        .attr("target", target)
        .attr("rel", relFor(target, undefined));
      const { onLinkClick } = props;
      return (
        onLinkClick === undefined
          ? link
          : link.on("click", (click) => onLinkClick(url, click), {
              preventDefault: true,
            })
      ).children(content);
    },
    Image: (_h, { url, alt, title }) =>
      components.image?.(h, { src: url, alt }) ??
      withStyleX(h.img, styles.image)
        .attr("src", url)
        .attr("alt", alt)
        .attr("title", Option.getOrUndefined(title)),
    Heading: (_h, heading, content) => {
      const level = Math.min(
        heading.level + (props.headingLevelStart ?? 1) - 1,
        6,
      ) as HeadingLevel;
      const id = places.headingIds.get(heading);
      return (
        components.heading?.(h, { level, id }, content) ??
        withStyleX(
          withThemeProps(
            elementOf(h, LEVEL_TO_TAG[level]),
            "markdown-heading",
            { density, level },
          ),
          [
            styles.headingBase,
            headingStyles[level],
            heading.level <= 3 ? spacing.majorHeading : spacing.minorHeading,
            ...proseStyles,
            ...edgeStyles(heading),
          ],
        )
          .attr("id", id)
          .attr("dir", inlineDirection(heading.content))
          .children(content)
      );
    },
    Paragraph: (_h, paragraph, content) => {
      if (places.bare.has(paragraph)) {
        bareContent.set(paragraph, content);
        return h.text("");
      }
      const [only] = paragraph.content;
      if (paragraph.content.length === 1 && only?._tag === "Image")
        return withStyleX(
          withThemeProps(elementOf(h, "div"), "markdown-image", { density }),
          components.image === undefined
            ? [spacing.image, ...edgeStyles(paragraph)]
            : [],
        ).children(content);
      return (
        components.paragraph?.(h, content) ??
        // A `<p>` cannot hold what an island or a custom part may draw.
        withStyleX(
          withThemeProps(elementOf(h, "div"), "markdown-paragraph", {
            density,
          }),
          [spacing.prose, ...proseStyles, ...edgeStyles(paragraph)],
        )
          .attr("role", "paragraph")
          .attr("dir", inlineDirection(paragraph.content))
          .children(content)
      );
    },
    CodeBlock: (_h, block, index) => {
      const info = Option.getOrUndefined(block.language);
      return (
        components.code?.(h, {
          code: block.value,
          language: /^\w+/u.exec(info ?? "")?.[0],
        }) ??
        withStyleX(
          withThemeProps(elementOf(h, "div"), "markdown-codeblock", {
            density,
          }),
          [spacing.panel, styles.codeBlockWrapper, ...edgeStyles(block)],
        ).children(
          CopyableCode(h, {
            key: `${props.key ?? "markdown"}-code-${String(index)}`,
            props: {
              code: block.value,
              ...fenceLanguage(info, props.codeLanguages ?? []),
              minWidth: maxWidth,
              isCentered,
            },
          }),
        )
      );
    },
    List: (_h, list, items) => {
      const isTasks = isTaskList(list);
      const drawn = listElement(
        h,
        {
          density: "compact",
          edge: "flush",
          listStyle: isTasks ? "none" : list.isOrdered ? "decimal" : "disc",
          start: list.isOrdered
            ? Option.getOrUndefined(list.startNumber)
            : undefined,
          xstyle: listStyles.noInlineClip,
        },
        { isBoxed: false },
      )
        .attr("aria-label", isTasks ? "Task list" : undefined)
        .children(items);
      return withStyleX(
        withThemeProps(elementOf(h, "div"), "markdown-list", { density }),
        [spacing.prose, ...proseStyles, ...edgeStyles(list)],
      ).children(drawn);
    },
    ListItem: (_h, item, blocks) => {
      const place = places.items.get(item);
      const depth = (place?.depth ?? 0) % 3;
      const isTasks = place !== undefined && isTaskList(place.list);
      const isNumbered = place?.list.isOrdered === true && !isTasks;
      const [only] = item.blocks;
      const label =
        only?._tag === "Paragraph" && places.bare.has(only)
          ? bareContent.get(only)
          : blocks;
      const task = Option.map(item.checked, (isChecked) =>
        checkbox(item, isChecked),
      );
      return itemRow<M, "li", R>(
        h,
        {
          as: "li",
          density: "compact",
          label: span(styles.fragment).children(label),
          startContent: isTasks ? Option.getOrUndefined(task) : undefined,
          marker: isTasks
            ? undefined
            : Option.match(task, {
                onSome: (box) => span(listStyles.taskMarker).children(box),
                onNone: () =>
                  isNumbered
                    ? span([listStyles.numberMarker, NUMBERS[depth]])
                    : span(listStyles.shapeMarker).children(
                        span(BULLETS[depth]),
                      ),
              }),
          xstyle: [
            listStyles.row,
            !isTasks && listStyles.countedRow,
            isNumbered && listStyles.numberedRow,
          ],
        },
        { hasMarkerColumn: isNumbered },
      ).attr("dir", blocksDirection(item.blocks));
    },
    Blockquote: (_h, quote, blocks) =>
      components.blockquote?.(h, blocks) ??
      withThemeProps(
        Blockquote(
          h,
          {
            xstyle: [
              spacing.panel,
              ...proseStyles,
              ...edgeStyles(quote),
            ] as stylex.StyleXStyles,
          },
          blocks,
        ),
        "markdown-blockquote",
        { density },
      ).attr("dir", blocksDirection(quote.blocks)),
    ThematicBreak: (_h, rule) =>
      components.hr?.(h) ??
      withStyleX(withThemeProps(h.hr, "markdown-hr", { density }), [
        styles.hr,
        spacing.hr,
        ...edgeStyles(rule),
      ]),
    Table: (_h, table, headerRow, bodyRows) =>
      withStyleX(
        withThemeProps(elementOf(h, "div"), "markdown-table", { density }),
        [
          styles.tableWrapper,
          spacing.panel,
          maxWidth !== undefined && dynamicStyles.blockWidth(maxWidth),
          isCentered && styles.centered,
          ...edgeStyles(table),
        ],
      ).children(
        withThemeProps(
          div([
            markdownTableStyles.scroller,
            focusOutlineStyles.focusVisible,
            markdownTableStyles.scrollerFocus,
            scrollEdgeFade,
          ]),
          "table-scroll-wrapper",
          {},
        )
          .attr("role", "group")
          .attr("aria-label", "Table")
          .attr("data-scroll-axis", "inline")
          .children(
            withStyleX(withThemeProps(elementOf(h, "table"), "table", {}), [
              tableStyles.table,
              tableStyles.base,
              markdownTableStyles.autoLayout,
              markdownTableStyles.outerEdge,
            ]).children(
              withThemeProps(
                elementOf(h, "thead"),
                "table-header",
                {},
              ).children(headerRow),
              withThemeProps(elementOf(h, "tbody"), "table-body", {}).children(
                bodyRows,
              ),
            ),
          ),
      ),
    TableRow: (_h, _row, cells) =>
      withStyleX(
        withThemeProps(elementOf(h, "tr"), "table-row", {}),
        tableRowMarker,
      ).children(cells),
    TableCell: (_h, cell, content, alignment, isHeader) => {
      const align =
        alignment === "Center" || alignment === "Right"
          ? cellStyles[alignment]
          : undefined;
      const dir = inlineDirection(cell.content);
      // The cell keeps the table's direction, which its rule and alignment
      // follow; the text in it takes its own.
      const drawn =
        dir === undefined
          ? content
          : div(alignment !== "None" && truncatedTextStyles.pageAlign)
              .attr("dir", dir)
              .children(content);
      return isHeader
        ? withStyleX(
            withThemeProps(elementOf(h, "th"), "table-header-cell", {
              density: "balanced",
            }),
            [
              headerStyles.cell,
              headerDensityStyles.balanced,
              headerStyles.divider,
              markdownTableStyles.wrappingCell,
              dividerColumnStyles.cell,
              cellStyles.header,
              dynamicStyles.cellMinWidth(
                `${String(places.columnWidths.get(cell) ?? 0)}ch`,
              ),
              align,
            ],
          )
            .attr("scope", "col")
            .children(drawn)
        : withStyleX(
            withThemeProps(elementOf(h, "td"), "table-cell", {
              density: "balanced",
            }),
            [
              cellDensityStyles.balanced,
              markdownTableStyles.wrappingCell,
              dividerRowStyles.cell,
              dividerColumnStyles.cell,
              cellStyles.body,
              align,
            ],
          ).children(drawn);
    },
  };
  return views;
};

const mapIslands = <M, R, A>(
  islands: Readonly<Record<string, MarkdownIsland<M, R>>> | undefined,
  pick: (island: MarkdownIsland<M, R>) => A,
): Readonly<Record<string, A>> =>
  Object.fromEntries(
    Object.entries(islands ?? {}).map(([name, island]) => [name, pick(island)]),
  );

const viewSource = <M, R>(
  h: Html.H<M>,
  source: string | KitMarkdown.Document,
  props: MarkdownProps<M, R>,
  isFading: boolean,
): readonly View.Content<M, R>[] => {
  const parsed =
    typeof source === "string"
      ? MarkdownParser.parseMarkdownLenient(source, {
          islands: mapIslands(props.islands, ({ attributes }) => attributes),
          inlineIslands: mapIslands(
            props.inlineIslands,
            ({ attributes }) => attributes,
          ),
        }).document
      : source;
  const islands = {
    islands: mapIslands(props.islands, ({ view }) => view),
    inlineIslands: mapIslands(props.inlineIslands, ({ view }) => view),
  };
  if (props.display !== "inline")
    return KitMarkdown.viewBlocks<M, R>(h, parsed, {
      views: documentViews(h, parsed, props, isFading),
      ...islands,
    });
  const line: KitMarkdown.Document = {
    blocks: [{ _tag: "Paragraph", content: inlineContent(parsed.blocks) }],
  };
  return KitMarkdown.viewBlocks<M, R>(h, line, {
    views: {
      ...documentViews(h, line, props, isFading),
      Paragraph: (_h, _paragraph, content) =>
        withStyleX(elementOf(h, "span"), styles.fragment).children(content),
    },
    ...islands,
  });
};

/**
 * Markdown in Astryx's look. Returns the root's builder, a `<div>` or, with
 * `display: "inline"`, a `<span>`, its content already drawn.
 */
export const Markdown = <M, R = never>(
  h: Html.H<M>,
  props: MarkdownProps<M, R>,
): ElementOf<M, "div" | "span", R> => {
  const { children: source, isStreaming } = props;
  const isInline = props.display === "inline";
  const root = withStyleX(
    withThemeProps(elementOf(h, isInline ? "span" : "div"), "markdown", {
      density: props.density ?? "default",
    }),
    [styles.root, isInline && styles.inlineRoot, props.xstyle],
  ).attr("role", isInline ? undefined : "document");
  if (isStreaming === undefined || typeof source !== "string")
    return root.children(viewSource(h, source, props, false));
  return root.children(
    RevealedSource(h, {
      key: props.key,
      props: { source, isStreaming },
      view: (revealed) =>
        withStyleX(
          elementOf(h, isInline ? "span" : "div"),
          styles.fragment,
        ).children(
          viewSource(
            h,
            isStreaming ? closeUnfinished(revealed.source) : revealed.source,
            props,
            isStreaming,
          ),
        ),
    }),
  );
};
