// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx 0.7.35's CodeDiff on the kit's Collapsible. Split rows share one
 * horizontal scroller. CodeDiff reads the first file in a patch. Use
 * splitUnifiedDiff to render each file separately.
 */

import {
  type CodeLanguage,
  tokenize,
  type TokenLine,
} from "@astryxdesign/core/CodeBlock";
import type {
  CodeDiffChangeIndicator,
  CodeDiffInlineHighlight,
  CodeDiffLineRef,
  CodeDiffSource,
  CodeDiffViewMode,
} from "@astryxdesign/core/CodeDiff";
import {
  type SyntaxThemeDefinition,
  syntaxThemeStyle,
} from "@astryxdesign/core/theme/syntax";
import {
  borderVars,
  colorVars,
  fontWeightVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitCollapsible from "effect/ui/kit/Collapsible";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Button } from "./Button.ts";
import {
  type DiffLine,
  inlineChanges,
  pairedLines,
  type Range,
  readCodeDiff,
} from "./codeDiffModel.ts";
import { Icon } from "./Icon.ts";
import {
  cssSize,
  elementOf,
  isRenderable,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { localeOf } from "./locale.ts";
import { Token } from "./Token.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

export type {
  CodeDiffChangeIndicator,
  CodeDiffInlineHighlight,
  CodeDiffLineRef,
  CodeDiffSource,
  CodeDiffViewMode,
} from "@astryxdesign/core/CodeDiff";
export { splitUnifiedDiff } from "@astryxdesign/core/CodeDiff";

const TAB_SIZE = 2;
const MAX_UNFOLDED_CHANGED_LINES = 2000;

const styles = stylex.create({
  fold: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacingVars["--spacing-3"],
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-3"],
    backgroundColor: "var(--color-syntax-diff-header)",
    color: "var(--color-syntax-punctuation)",
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    borderBlockEndWidth: borderVars["--border-width"],
    borderBlockEndStyle: "solid",
    borderBlockEndColor: colorVars["--color-border"],
  },
  root: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    overflow: "hidden",
    isolation: "isolate",
    borderRadius: radiusVars["--radius-element"],
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderColor: colorVars["--color-border"],
    backgroundColor: "var(--color-syntax-background)",
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    minWidth: 0,
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-3"],
    backgroundColor: colorVars["--color-background-surface"],
    color: colorVars["--color-text-primary"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
  headerDivider: {
    borderBottomWidth: borderVars["--border-width"],
    borderBottomStyle: "solid",
    borderBottomColor: colorVars["--color-border"],
  },
  toggle: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    minWidth: 0,
    padding: 0,
    borderWidth: 0,
    borderStyle: "none",
    borderRadius: radiusVars["--radius-element"],
    backgroundColor: "transparent",
    color: "inherit",
    font: "inherit",
    textAlign: "start",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
  },
  path: {
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    fontFamily: typographyVars["--font-family-code"],
    fontWeight: fontWeightVars["--font-weight-medium"],
  },
  stats: {
    display: "inline-flex",
    gap: spacingVars["--spacing-1"],
    flexShrink: 0,
    fontFamily: typographyVars["--font-family-code"],
  },
  statAdded: {
    color: colorVars["--color-text-green"],
  },
  statRemoved: {
    color: colorVars["--color-text-red"],
  },
  endContent: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    marginInlineStart: "auto",
    flexShrink: 0,
  },
  viewport: {
    minWidth: 0,
    direction: "ltr",
  },
  message: {
    paddingBlock: spacingVars["--spacing-3"],
    paddingInline: spacingVars["--spacing-4"],
    color: "var(--color-syntax-punctuation)",
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
  table: {
    borderCollapse: "collapse",
    borderSpacing: 0,
    fontFamily: typographyVars["--font-family-code"],
    fontSize: typeScaleVars["--text-code-size"],
    lineHeight: typeScaleVars["--text-code-leading"],
    color: "var(--color-syntax-variable)",
    tabSize: TAB_SIZE,
  },
  tableScroll: {
    width: "max-content",
    minWidth: "100%",
  },
  tableWrapped: {
    width: "100%",
    tableLayout: "fixed",
  },
  gutter: {
    paddingBlock: 0,
    paddingInline: spacingVars["--spacing-2"],
    textAlign: "end",
    verticalAlign: "top",
    whiteSpace: "nowrap",
    userSelect: "none",
    color: "var(--color-syntax-punctuation)",
  },
  gutterAdded: {
    color: "var(--color-syntax-added-marker)",
  },
  gutterRemoved: {
    color: "var(--color-syntax-removed-marker)",
  },
  gutterButton: {
    display: "inline",
    position: "relative",
    padding: 0,
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",
    borderRadius: radiusVars["--radius-element"],
    backgroundColor: "transparent",
    color: "inherit",
    font: "inherit",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    textDecorationLine: {
      default: "none",
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": "underline",
      },
    },
    "::before": {
      content: '""',
      position: "absolute",
      insetBlock: 0,
      insetInline: "min(0px, calc((100% - 24px) / 2))",
    },
  },
  marker: {
    position: "relative",
    paddingBlock: 0,
    paddingInlineStart: spacingVars["--spacing-1"],
    paddingInlineEnd: spacingVars["--spacing-2"],
    verticalAlign: "top",
    whiteSpace: "pre",
    userSelect: "none",
    color: "var(--color-syntax-punctuation)",
  },
  sticky: {
    position: "sticky",
    zIndex: 1,
    backgroundColor: "var(--color-syntax-background)",
  },
  markerAdded: {
    color: "var(--color-syntax-added-marker)",
  },
  markerRemoved: {
    color: "var(--color-syntax-removed-marker)",
  },
  ltr: {
    direction: "ltr",
    unicodeBidi: "isolate",
  },
  code: {
    textAlign: "start",
    paddingBlock: 0,
    paddingInlineStart: 0,
    paddingInlineEnd: spacingVars["--spacing-4"],
    verticalAlign: "top",
    whiteSpace: "pre",
  },
  codeWrapped: {
    whiteSpace: "pre-wrap",
    wordBreak: "normal",
    overflowWrap: "anywhere",
    "--_astryx-text-overflow-wrap": "anywhere",
  },
  added: {
    backgroundImage:
      "linear-gradient(var(--color-syntax-added), var(--color-syntax-added))",
  },
  removed: {
    backgroundImage:
      "linear-gradient(var(--color-syntax-removed), var(--color-syntax-removed))",
  },
  change: {
    borderRadius: radiusVars["--radius-inner"],
    boxDecorationBreak: "clone",
  },
  changeAdded: {
    backgroundColor: "var(--color-syntax-added)",
    backgroundImage:
      "linear-gradient(var(--color-syntax-added), var(--color-syntax-added))",
  },
  changeRemoved: {
    backgroundColor: "var(--color-syntax-removed)",
    backgroundImage:
      "linear-gradient(var(--color-syntax-removed), var(--color-syntax-removed))",
  },
  filler: {
    backgroundColor: "var(--color-syntax-diff-header)",
  },
  hunk: {
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-3"],
    textAlign: "start",
    backgroundColor: "var(--color-syntax-diff-header)",
    color: "var(--color-syntax-punctuation)",
    whiteSpace: "pre",
    borderBlockWidth: borderVars["--border-width"],
    borderBlockStyle: "solid",
    borderBlockColor: colorVars["--color-border"],
  },
  hunkTextSticky: {
    position: "sticky",
    insetInlineStart: spacingVars["--spacing-3"],
  },
  splitHunk: {
    position: "relative",
    "::after": {
      content: '""',
      position: "absolute",
      insetBlock: 0,
      insetInlineStart: `calc(50% - ${borderVars["--border-width"]})`,
      width: borderVars["--border-width"],
      backgroundColor: colorVars["--color-border"],
      pointerEvents: "none",
    },
  },
  annotation: {
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-3"],
    verticalAlign: "top",
    whiteSpace: "normal",
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    color: colorVars["--color-text-primary"],
    backgroundColor: colorVars["--color-background-surface"],
    borderBlockWidth: borderVars["--border-width"],
    borderBlockStyle: "solid",
    borderBlockColor: colorVars["--color-border"],
  },
  splitRow: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  cells: {
    display: "grid",
    gridTemplateColumns: "var(--diff-gutters) minmax(0, 1fr)",
  },
  old: {
    backgroundClip: "padding-box",
    borderInlineEndWidth: borderVars["--border-width"],
    borderInlineEndStyle: "solid",
    borderInlineEndColor: colorVars["--color-border"],
  },
  number: { insetInlineStart: "var(--diff-offset, 0px)" },
  gutters: (columns: string) => ({ "--diff-gutters": columns }),
  offset: (offset: string) => ({ "--diff-offset": offset }),
  chevronOpen: { transform: "rotate(90deg)" },
  chevron: {
    display: "inline-flex",
    flexShrink: 0,
    color: colorVars["--color-icon-secondary"],
    transform: { default: null, ":dir(rtl)": "scaleX(-1)" },
  },
  padded: { paddingInlineStart: spacingVars["--spacing-3"] },
  bar: {
    position: "absolute",
    insetBlock: 0,
    insetInlineStart: 0,
    width: `calc(3 * ${borderVars["--border-width"]})`,
    boxSizing: "border-box",
    borderInlineStartWidth: {
      default: null,
      "@media (forced-colors: active)": `calc(3 * ${borderVars["--border-width"]})`,
    },
    borderInlineStartColor: {
      default: null,
      "@media (forced-colors: active)": "CanvasText",
    },
  },
  barAdded: {
    backgroundColor: "var(--color-syntax-added-marker)",
    borderInlineStartStyle: {
      default: null,
      "@media (forced-colors: active)": "solid",
    },
  },
  barRemoved: {
    backgroundImage: `repeating-linear-gradient(to bottom, var(--color-syntax-removed-marker) 0 calc(2 * ${borderVars["--border-width"]}), transparent calc(2 * ${borderVars["--border-width"]}) calc(4 * ${borderVars["--border-width"]}))`,
    borderInlineStartStyle: {
      default: null,
      "@media (forced-colors: active)": "dashed",
    },
  },
  forcedAdded: {
    position: "relative",
    "@media (forced-colors: active)": {
      "::before": {
        content: '""',
        position: "absolute",
        insetBlock: 0,
        insetInlineStart: 0,
        borderInlineStartWidth: `calc(3 * ${borderVars["--border-width"]})`,
        borderInlineStartStyle: "solid",
        borderInlineStartColor: "CanvasText",
        pointerEvents: "none",
      },
    },
  },
  forcedRemoved: {
    "@media (forced-colors: active)": {
      "::before": { borderInlineStartStyle: "dashed" },
    },
  },
});

export interface CodeDiffProps<M, R = never> {
  /** Identifies a diff. Give pathless diffs a key to enable large-file folding. */
  readonly key?: string | undefined;
  readonly source: CodeDiffSource;
  readonly viewMode?: CodeDiffViewMode | undefined;
  readonly language?: string | CodeLanguage | undefined;
  readonly codeLanguages?: readonly CodeLanguage[] | undefined;
  readonly hasLineNumbers?: boolean | undefined;
  readonly isWrapped?: boolean | undefined;
  readonly changeIndicator?: CodeDiffChangeIndicator | undefined;
  readonly inlineHighlight?: CodeDiffInlineHighlight | undefined;
  readonly hasChangeBackground?: boolean | undefined;
  readonly collapsible?:
    | boolean
    | {
        readonly defaultIsOpen?: boolean | undefined;
        readonly isOpen?: boolean | undefined;
        readonly onOpenChange?: ((open: boolean) => M) | undefined;
      }
    | undefined;
  readonly endContent?: View.Input<M, R>;
  readonly renderLineAnnotation?:
    | ((ref: CodeDiffLineRef) => View.Input<M, R>)
    | undefined;
  readonly onLineNumberClick?: ((ref: CodeDiffLineRef) => M) | undefined;
  readonly maxHeight?: number | string | undefined;
  readonly syntaxTheme?: SyntaxThemeDefinition | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const CodeDiffOmittedProps = {
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

const ToggleMessage = UiSchema.TaggedEnum({
  Toggled: { open: Schema.Boolean },
});

const Disclosure = Html.component({
  name: "AstryxCodeDiffDisclosure",
  props: Schema.Struct({
    defaultOpen: Schema.Boolean,
    open: Schema.UndefinedOr(Schema.Boolean),
  }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: ToggleMessage,
  events: ToggleMessage,
}).make({
  init: ($) => ({ open: $.props.defaultOpen }),
  update: ($, { open }) =>
    $.evolve({ open }).emit(ToggleMessage.Toggled({ open })),
  parts: (p, model) =>
    p.child(KitCollapsible.Collapsible, {
      props: { open: p.props.open ?? model.open, keepMounted: true },
      onEmit: {
        Toggled: ({ open }) => ToggleMessage.Toggled({ open }),
        Settled: () => undefined,
      },
      parts: (parts) => parts,
    }),
});

type DisclosureParts = Parameters<
  NonNullable<Parameters<typeof Disclosure>[1]["view"]>
>[0];

const builtIns: Readonly<Record<string, string>> = {
  ts: "ts",
  mts: "ts",
  cts: "ts",
  tsx: "tsx",
  js: "js",
  mjs: "js",
  cjs: "js",
  jsx: "jsx",
  json: "json",
  html: "html",
  htm: "html",
  xml: "xml",
  svg: "svg",
  css: "css",
  scss: "scss",
  less: "less",
  py: "python",
  sh: "bash",
  bash: "bash",
  zsh: "zsh",
  php: "php",
  hack: "hack",
  yaml: "yaml",
  yml: "yaml",
  md: "markdown",
  markdown: "markdown",
  c: "c",
  h: "c",
  cpp: "cpp",
  cc: "cpp",
  cxx: "cpp",
  hpp: "cpp",
  hh: "cpp",
  sql: "sql",
  rs: "rust",
  kt: "kotlin",
  kts: "kotlin",
  swift: "swift",
  go: "go",
};
const inferLanguage = (
  path: string | undefined,
  languages: readonly CodeLanguage[] | undefined,
) => {
  const file = path?.split("/").at(-1)?.toLowerCase() ?? "";
  const extension = file.includes(".") ? (file.split(".").at(-1) ?? "") : "";
  return (
    languages?.findLast(
      (language) =>
        language.fileExtensions.some(
          (entry) => entry.toLowerCase() === extension,
        ) || language.fileNames.some((entry) => entry.toLowerCase() === file),
    ) ??
    (Object.hasOwn(builtIns, extension) ? builtIns[extension] : undefined) ??
    "plaintext"
  );
};

const rowRef = (line: DiffLine): CodeDiffLineRef | undefined => {
  const side = line.kind === "removed" ? "old" : "new";
  const lineNumber = line[side];
  return lineNumber === undefined
    ? undefined
    : { side, lineNumber, kind: line.kind, text: line.text };
};

const tokenColor = (type: string) =>
  /^[a-z]+$/u.test(type) ? `var(--color-syntax-${type})` : undefined;

const codePieces = <M>(
  h: Html.H<M>,
  line: DiffLine,
  tokens: TokenLine,
  changes: readonly Range[],
) => {
  const boundaries = new Set([0, line.text.length]);
  for (const token of tokens) {
    boundaries.add(token.start);
    boundaries.add(token.end);
  }
  for (const [start, end] of changes) {
    boundaries.add(start);
    boundaries.add(end);
  }
  const points = [...boundaries].toSorted((a, b) => a - b);
  let tokenIndex = 0;
  let changeIndex = 0;
  return points.slice(0, -1).map((start, index) => {
    const end = points[index + 1] ?? line.text.length;
    while ((tokens[tokenIndex]?.end ?? Infinity) <= start) tokenIndex += 1;
    while ((changes[changeIndex]?.[1] ?? Infinity) <= start) changeIndex += 1;
    const token = tokens[tokenIndex];
    const change = changes[changeIndex];
    const highlighted = change !== undefined && change[0] <= start;
    const color =
      token !== undefined && token.start <= start
        ? tokenColor(token.type)
        : undefined;
    const text = line.text.slice(start, end);
    return highlighted || color !== undefined
      ? withStyleX(
          elementOf(h, "span"),
          [
            highlighted && styles.change,
            highlighted &&
              (line.kind === "added"
                ? styles.changeAdded
                : styles.changeRemoved),
          ],
          color === undefined ? {} : { color },
        ).children(text)
      : text;
  });
};

export const CodeDiff = <M, R = never>(
  h: Html.H<M>,
  props: CodeDiffProps<M, R>,
) => {
  const file = readCodeDiff(props.source);
  const viewMode = props.viewMode ?? "unified";
  const split = viewMode === "split";
  const isWrapped = props.isWrapped === true;
  const language =
    props.language ?? inferLanguage(file.path, props.codeLanguages);
  const numbered = props.hasLineNumbers !== false;
  const marker = props.changeIndicator ?? "classic";
  const displayPath =
    file.status === "renamed" && file.oldPath !== undefined
      ? `${file.oldPath} → ${file.path ?? ""}`
      : file.path;
  const hasHeader = displayPath !== undefined || isRenderable(props.endContent);
  const options =
    typeof props.collapsible === "object" ? props.collapsible : undefined;
  const key = props.key ?? displayPath;
  const changed = file.added + file.removed;
  const foldKey =
    key === undefined || changed <= MAX_UNFOLDED_CHANGED_LINES
      ? undefined
      : `${key}:large`;
  const renderAnnotation = props.renderLineAnnotation;
  const hasAnnotation =
    foldKey !== undefined &&
    renderAnnotation !== undefined &&
    file.hunks.some(({ lines }) =>
      lines.some((line) => {
        const ref = rowRef(line);
        return ref !== undefined && isRenderable(renderAnnotation(ref));
      }),
    );

  const draw = (disclosure?: DisclosureParts, fold?: DisclosureParts) => {
    const unwrapped = !isWrapped;
    const digits = file.hunks.reduce(
      (max, hunk) =>
        hunk.lines.reduce(
          (acc, line) =>
            Math.max(
              acc,
              String(Math.max(line.old ?? 0, line.new ?? 0)).length,
            ),
          max,
        ),
      1,
    );
    const numberWidth = `calc(${String(digits)}ch + 2 * ${spacingVars["--spacing-2"]})`;
    const markerWidth =
      marker === "classic"
        ? `calc(1ch + ${spacingVars["--spacing-1"]} + ${spacingVars["--spacing-2"]})`
        : `calc(${spacingVars["--spacing-1"]} + ${spacingVars["--spacing-2"]})`;
    const gutters = [
      numbered && numberWidth,
      !split && numbered && numberWidth,
      marker !== "none" && markerWidth,
    ]
      .filter(Boolean)
      .join(" ");
    const status =
      file.status === "added"
        ? ({ label: "Added", color: "green" } as const)
        : file.status === "deleted"
          ? ({ label: "Deleted", color: "red" } as const)
          : file.status === "renamed"
            ? ({ label: "Renamed", color: "blue" } as const)
            : undefined;
    const path = withStyleX(
      withThemeProps(elementOf(h, "span"), "code-diff-path", {}),
      [styles.path, styles.ltr],
    ).children(displayPath);
    const heading =
      disclosure === undefined
        ? path
        : withStyleX(disclosure.trigger(elementOf(h, "button")), [
            styles.toggle,
            focusOutlineStyles.focusVisible,
          ]).children(
            withStyleX(elementOf(h, "span"), styles.chevron).children(
              Icon(h, {
                icon: "chevronRight",
                size: "xsm",
                color: "inherit",
                xstyle: disclosure.open ? styles.chevronOpen : undefined,
              }),
            ),
            path,
          );

    const rowTint = (kind: DiffLine["kind"]) =>
      props.hasChangeBackground !== false && kind !== "context" && styles[kind];

    const lineNumber = (
      line: DiffLine,
      side: "old" | "new",
      offset: string,
    ) => {
      const number = line[side];
      const ref = rowRef(line);
      const action =
        ref?.side === side ? props.onLineNumberClick?.(ref) : undefined;
      const text = number === undefined ? "" : String(number);
      return withStyleX(elementOf(h, "div"), [
        styles.gutter,
        unwrapped && styles.sticky,
        unwrapped && styles.number,
        unwrapped && styles.offset(offset),
        unwrapped && rowTint(line.kind),
        line.kind === "added" && styles.gutterAdded,
        line.kind === "removed" && styles.gutterRemoved,
      ])
        .attr("role", "cell")
        .children(
          action === undefined
            ? text
            : withStyleX(elementOf(h, "button"), [
                styles.gutterButton,
                focusOutlineStyles.focusVisible,
              ])
                .attr("type", "button")
                .attr(
                  "aria-label",
                  `${side === "old" ? "Old" : "New"} line ${text}`,
                )
                .on("click", action)
                .children(text),
        );
    };
    const lineCell = (
      line: DiffLine | undefined,
      side: "old" | "new",
      tokens: TokenLine,
      ranges: readonly Range[],
    ) => {
      if (line === undefined)
        return withStyleX(elementOf(h, "div"), [
          styles.filler,
          side === "old" && styles.old,
        ]);
      const changed = line.kind !== "context";
      const added = line.kind === "added";
      const numberSides: readonly ("old" | "new")[] = split
        ? [side]
        : ["old", "new"];
      return withStyleX(elementOf(h, "div"), [
        styles.cells,
        styles.gutters(gutters),
        split && side === "old" && styles.old,
        rowTint(line.kind),
        marker === "none" && changed && styles.forcedAdded,
        marker === "none" && changed && !added && styles.forcedRemoved,
      ])
        .attr("role", "presentation")
        .attr("data-diff", line.kind)
        .children(
          numbered &&
            numberSides.map((which, index) =>
              lineNumber(line, which, index === 0 ? "0px" : numberWidth),
            ),
          marker !== "none" &&
            withStyleX(elementOf(h, "div"), [
              styles.marker,
              unwrapped && styles.sticky,
              unwrapped && rowTint(line.kind),
              unwrapped && styles.number,
              unwrapped &&
                styles.offset(
                  numbered
                    ? split
                      ? numberWidth
                      : `calc(2 * ${numberWidth})`
                    : "0px",
                ),
              added ? styles.markerAdded : changed && styles.markerRemoved,
            ])
              .attr("aria-hidden", "true")
              .children(
                marker === "classic"
                  ? changed
                    ? added
                      ? "+"
                      : "-"
                    : " "
                  : changed &&
                      withStyleX(elementOf(h, "span"), [
                        styles.bar,
                        added ? styles.barAdded : styles.barRemoved,
                      ]),
              ),
          withStyleX(elementOf(h, "div"), [
            styles.code,
            isWrapped && styles.codeWrapped,
            !numbered && marker === "none" && styles.padded,
          ])
            .attr("role", "cell")
            .children(
              changed &&
                VisuallyHidden(h, {}).children(added ? "Added" : "Removed"),
              codePieces(h, line, tokens, ranges),
            ),
        );
    };
    const annotation = (line: DiffLine | undefined) => {
      const ref = line === undefined ? undefined : rowRef(line);
      const content =
        ref === undefined ? undefined : props.renderLineAnnotation?.(ref);
      return isRenderable(content)
        ? withStyleX(elementOf(h, "div"), styles.annotation)
            .attr("role", "cell")
            .children(content)
        : undefined;
    };

    const rows =
      disclosure?.open === false || fold?.open === false
        ? []
        : file.hunks.flatMap(({ header, lines }, hunkIndex) => {
            const oldLines = lines.filter((line) => line.kind !== "added");
            const newLines = lines.filter((line) => line.kind !== "removed");
            const oldTokens = tokenize(
              oldLines.map(({ text }) => text).join("\n"),
              language,
            );
            const newTokens = tokenize(
              newLines.map(({ text }) => text).join("\n"),
              language,
            );
            const oldByLine = new Map(
              oldLines.map((line, index) => [line, oldTokens[index]]),
            );
            const newByLine = new Map(
              newLines.map((line, index) => [line, newTokens[index]]),
            );
            const rangeByLine = new Map<DiffLine, readonly Range[]>();
            const pairs = pairedLines(lines);
            const granularity = props.inlineHighlight ?? "word";
            if (granularity !== "none")
              for (const [old, next] of pairs) {
                if (old?.kind !== "removed" || next?.kind !== "added") continue;
                const [oldRanges, newRanges] = inlineChanges(
                  old.text,
                  next.text,
                  granularity,
                );
                rangeByLine.set(old, oldRanges);
                rangeByLine.set(next, newRanges);
              }
            const cell = (line: DiffLine | undefined, side: "old" | "new") =>
              lineCell(
                line,
                side,
                line === undefined
                  ? []
                  : ((side === "old" ? oldByLine : newByLine).get(line) ?? []),
                line === undefined ? [] : (rangeByLine.get(line) ?? []),
              );
            return [
              withStyleX(elementOf(h, "div"), [
                styles.hunk,
                split && styles.splitHunk,
              ])
                .key(`hunk-${String(hunkIndex)}`)
                .attr("role", "row")
                .children(
                  withStyleX(
                    elementOf(h, "span"),
                    unwrapped && styles.hunkTextSticky,
                  )
                    .attr("role", "cell")
                    .children(header),
                ),
              ...(split
                ? pairs.flatMap(([old, next]) => {
                    const left = old === next ? undefined : annotation(old);
                    const right = annotation(next);
                    return [
                      withStyleX(elementOf(h, "div"), styles.splitRow)
                        .attr("role", "row")
                        .children(cell(old, "old"), cell(next, "new")),
                      (left !== undefined || right !== undefined) &&
                        withStyleX(elementOf(h, "div"), styles.splitRow)
                          .attr("role", "row")
                          .children(
                            left ?? elementOf(h, "div"),
                            right ?? elementOf(h, "div"),
                          ),
                    ];
                  })
                : lines.flatMap((line) => {
                    const note = annotation(line);
                    return [
                      elementOf(h, "div")
                        .attr("role", "row")
                        .children(
                          cell(line, line.kind === "removed" ? "old" : "new"),
                        ),
                      note === undefined
                        ? null
                        : elementOf(h, "div")
                            .attr("role", "row")
                            .children(note),
                    ];
                  })),
            ];
          });
    const maxHeight = cssSize(props.maxHeight);
    const body =
      file.hunks.length === 0
        ? withStyleX(elementOf(h, "div"), styles.message).children(
            file.status === "binary" ? "Binary file" : "No changes",
          )
        : withStyleX(
            elementOf(h, "div"),
            [styles.viewport, focusOutlineStyles.focusVisible],
            {
              overflow: "auto",
              ...(maxHeight === undefined ? {} : { maxHeight }),
            },
          )
            .attr("role", "group")
            .attr("aria-label", displayPath ?? "Code diff")
            .children(
              withStyleX(elementOf(h, "div"), [
                styles.table,
                isWrapped ? styles.tableWrapped : styles.tableScroll,
              ])
                .attr("role", "table")
                .attr(
                  "aria-label",
                  split ? "Original and changed code" : "Changes",
                )
                .children(rows),
            );
    const content =
      fold === undefined
        ? body
        : [
            withStyleX(elementOf(h, "div"), styles.fold).children(
              `Large change: ${new Intl.NumberFormat(localeOf(h)).format(changed)} lines`,
              Button(h, {
                label: fold.open ? "Hide full diff" : "Show full diff",
                size: "sm",
                variant: "secondary",
                element: fold.trigger(h.button),
              }),
            ),
            fold.panel(h.div)?.children(fold.open && body),
          ];
    const root = withStyleX(
      withThemeProps(elementOf(h, "div"), "code-diff", { viewMode }),
      [styles.root, props.xstyle],
      props.syntaxTheme === undefined
        ? {}
        : syntaxThemeStyle(props.syntaxTheme),
    );
    return root.children(
      hasHeader &&
        withStyleX(
          withThemeProps(elementOf(h, "div"), "code-diff-header", {}),
          [styles.header, disclosure?.open !== false && styles.headerDivider],
        ).children(
          heading,
          status !== undefined && Token(h, { size: "sm", ...status }),
          (file.added > 0 || file.removed > 0) &&
            withStyleX(elementOf(h, "span"), [
              styles.stats,
              styles.ltr,
            ]).children(
              withStyleX(elementOf(h, "span"), styles.statAdded)
                .attr("aria-hidden", "true")
                .children(`+${String(file.added)}`),
              withStyleX(elementOf(h, "span"), styles.statRemoved)
                .attr("aria-hidden", "true")
                .children(`−${String(file.removed)}`),
              VisuallyHidden(h, {}).children(
                `${String(file.added)} added, ${String(file.removed)} removed`,
              ),
            ),
          isRenderable(props.endContent) &&
            withStyleX(elementOf(h, "div"), styles.endContent).children(
              props.endContent,
            ),
        ),
      disclosure === undefined
        ? content
        : disclosure
            .panel(elementOf(h, "div"))
            ?.children(disclosure.open && content),
    );
  };

  const fileView = (disclosure?: DisclosureParts) =>
    foldKey === undefined
      ? draw(disclosure)
      : Disclosure(h, {
          key: foldKey,
          props: { defaultOpen: hasAnnotation, open: undefined },
          view: (fold) => draw(disclosure, fold),
        });

  return displayPath === undefined || props.collapsible === false
    ? fileView()
    : Disclosure(h, {
        key,
        props: {
          defaultOpen: options?.defaultIsOpen ?? true,
          open: options?.isOpen,
        },
        onEmit: { Toggled: ({ open }) => options?.onOpenChange?.(open) },
        view: fileView,
      });
};
