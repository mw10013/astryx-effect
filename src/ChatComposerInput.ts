// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChatComposerInput`, its look ported from Astryx 0.7.35
 * `Chat/ChatComposerInput.tsx`, `Chat/useTriggerMenu.tsx` and
 * `Chat/ChatPastedTextToken.tsx`: a text box that grows with its text, holds
 * tokens, and suggests what to put after a trigger such as `@`. The styles are
 * copied, since Astryx keeps them private.
 *
 * The app holds the draft, a `ChatDraft`, and its `revision`, where Astryx
 * passes text and keeps the tokens in the page. Store both from each `Edited`
 * event. To refuse an edit, store the new `revision` alone; to change the draft
 * from the app, change it alone. A draft with an older revision is ignored, so
 * an app that shows another conversation gives the composer another `key`.
 *
 * - `InsertIntoChatComposer` and `FocusChatComposer` are Astryx's `handleRef`;
 *   they find the composer by the ref passed as `editorRef`.
 * - Suggestions are data: the app answers each `Queried` with rows, or with
 *   none. Until it does, a plain Enter does not send; it takes the first row
 *   once there is one.
 * - Undo covers every edit. A draft the app sets itself starts it anew.
 * - A long paste is a token by default. A press on it, or Alt+Down beside it,
 *   opens a card with the text; Astryx's opens on hover.
 * - Pasted files are taken before pasted text, as Astryx's are, but for a copy
 *   of cells or rich text, which holds a picture of itself.
 * - A press on a suggestion accepts on release, so a finger can scroll the list.
 *
 * It draws no focus ring, as Astryx's does not: `ChatComposer`, or the frame an
 * app draws around it, shows one.
 */

import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import {
  overlayPaddingReset,
  paddingStyles,
} from "@astryxdesign/core/Layout/padding.stylex";
import {
  colorVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import type * as Renderer from "effect/ui/Renderer";
import type * as View from "effect/ui/View";

import { Badge } from "./Badge.ts";
import { Button } from "./Button.ts";
import { chipLookOf, chipStyles } from "./chatChip.ts";
import type { ChatDraftSegment } from "./chatDraft.ts";
import { ChatEditor, type ChatSuggestion } from "./chatEditor.ts";
import type { ChatToken } from "./chatToken.ts";
import type { EnterKeyHint } from "./fieldParts.ts";
import { Icon } from "./Icon.ts";
import type { IconName } from "./icons.ts";
import {
  elementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import {
  POPOVER_ENTRANCE,
  popoverPositionerStyles,
  popoverStyles,
} from "./Popover.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

export {
  ChatDraft,
  ChatDraftSegment,
  append,
  emptyDraft,
  expandToken,
  fromSegments,
  fromText,
  isEmpty,
  serialize,
  textSegment,
  tokenSegment,
  tokensOf,
} from "./chatDraft.ts";
export {
  ChatSuggestion,
  ChatSuggestions,
  FocusChatComposer,
  InsertIntoChatComposer,
  WriteToChatComposer,
} from "./chatEditor.ts";
export { ChatInsertion } from "./chatInsertion.ts";
export { ChatToken } from "./chatToken.ts";
export { ChatTrigger } from "./chatTriggers.ts";

const LINE_HEIGHT = 22;
const ROW = "22px";
const MAX_ROWS = 8;

// iOS alone supports `-webkit-touch-callout`, and zooms to a focused control
// under 16px.
const FONT_SIZE = {
  default: typeScaleVars["--text-body-size"],
  "@media (pointer: coarse)": {
    default: null,
    "@supports (-webkit-touch-callout: none)": `max(1rem, ${typeScaleVars["--text-body-size"]})`,
  },
} as const;

// Copied from Astryx 0.7.35 `Chat/ChatComposerInput.tsx`. The root is a grid
// whose cell the editor shares with the draft a server draws.
const styles = stylex.create({
  root: {
    position: "relative",
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    minHeight: ROW,
  },
  editable: {
    gridArea: "1 / 1",
    boxSizing: "border-box",
    minHeight: ROW,
    outline: "none",
    whiteSpace: "pre-wrap",
    wordBreak: "normal",
    overflowWrap: "anywhere",
    overflowY: "auto",
    fontSize: FONT_SIZE,
    lineHeight: ROW,
    fontFamily: typographyVars["--font-family-body"],
    color: colorVars["--color-text-primary"],
    caretColor: colorVars["--color-accent"],
    // Dictated words that may still change. Astryx slants them too, which a
    // highlight cannot.
    "::highlight(astryx-chat-interim)": {
      color: colorVars["--color-text-secondary"],
    },
    paddingInline: spacingVars["--spacing-1"],
  },
  maxHeight: (height: string) => ({ maxHeight: height }),
  placeholder: {
    position: "absolute",
    top: 0,
    insetInlineStart: 0,
    insetInlineEnd: 0,
    pointerEvents: "none",
    color: colorVars["--color-text-secondary"],
    fontSize: FONT_SIZE,
    lineHeight: ROW,
    fontFamily: typographyVars["--font-family-body"],
    userSelect: "none",
    paddingInline: spacingVars["--spacing-1"],
    // Astryx's wraps, over what is under a text box of one row.
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    // `data-empty` changes before the next render.
    display: {
      default: "none",
      [stylex.when.siblingBefore(":is([data-empty])")]: "block",
    },
  },
  placeholderShown: {
    display: "block",
  },
  disabled: {
    opacity: 0.5,
    pointerEvents: "none",
  },
  // The kit's positioner sits in an empty portal box, which would narrow it.
  surface: {
    width: "max-content",
  },
  anchor: {
    position: "absolute",
    width: "1px",
    pointerEvents: "none",
  },
});

// Copied from Astryx 0.7.35 `Chat/useTriggerMenu.tsx`.
const menuStyles = stylex.create({
  dropdown: {
    boxSizing: "border-box",
    maxHeight: "240px",
    overflowY: "auto",
    overscrollBehavior: "contain",
    padding: spacingVars["--spacing-1"],
    minWidth: "180px",
  },
  item: {
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    width: "100%",
    padding: spacingVars["--spacing-2"],
    borderRadius: radiusVars["--radius-element"],
    cursor: "pointer",
    textAlign: "start",
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    color: colorVars["--color-text-primary"],
  },
  itemHighlighted: {
    backgroundColor: colorVars["--color-overlay-hover"],
    // Forced colors drop the fill.
    outlineWidth: { default: null, "@media (forced-colors: active)": "1px" },
    outlineStyle: { default: null, "@media (forced-colors: active)": "solid" },
    outlineOffset: { default: null, "@media (forced-colors: active)": "-1px" },
  },
  itemLabel: {
    flex: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  message: {
    padding: spacingVars["--spacing-3"],
    textAlign: "center",
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
  },
  groupHeading: {
    paddingInline: spacingVars["--spacing-2"],
    paddingBlockStart: spacingVars["--spacing-2"],
    paddingBlockEnd: spacingVars["--spacing-1"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    userSelect: "none",
  },
});

// Copied from Astryx 0.7.35 `Chat/ChatPastedTextToken.tsx`.
const cardStyles = stylex.create({
  preview: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-2"],
    maxWidth: "480px",
  },
  previewText: {
    fontFamily: typographyVars["--font-family-code"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-primary"],
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
    maxHeight: "240px",
    overflowY: "auto",
  },
  footer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacingVars["--spacing-2"],
  },
  meta: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
  },
});

type EditorOptions<M> = Parameters<typeof ChatEditor<M>>[1];

export type ChatComposerInputBehavior = Omit<
  EditorOptions<never>["props"],
  "lookOf" | "openableTokens"
>;

export interface ChatComposerInputLookProps<M, R = never> {
  /** Names the text box; `Message input` by default. */
  readonly label?: string | undefined;
  /** Shown while the draft is empty. */
  readonly placeholder?: string | undefined;
  /** The rows it grows to before it scrolls; `8` by default. */
  readonly maxRows?: number | undefined;
  /** What a touch keyboard calls its Enter key; `send` by default. */
  readonly enterKeyHint?: EnterKeyHint | undefined;
  /** Draws a suggestion's row; its `label` by default. */
  readonly renderSuggestion?:
    | ((item: ChatSuggestion) => View.Input<M, R>)
    | undefined;
  /**
   * Draws what a token's card shows, for every token. Without it only a pasted
   * text has a card.
   */
  readonly renderTokenCard?:
    | ((token: ChatToken) => View.Input<M, R>)
    | undefined;
  /** StyleX styles merged after the root's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface ChatComposerInputOptions<M, R = never>
  extends ChatComposerInputLookProps<M, R>, Pick<EditorOptions<M>, "onEmit"> {
  /** Its own among its siblings, and for each conversation. */
  readonly key?: string | undefined;
  readonly props: ChatComposerInputBehavior;
  /** What the insert and focus commands find the composer by. */
  readonly editorRef?: Renderer.Ref<HTMLDivElement> | undefined;
}

const behaviorOmission = (reason: string) =>
  ({ rule: "kit-owns-it", reason }) as const;

export const ChatComposerInputOmittedProps = {
  handleRef: {
    rule: "react-runtime",
    reason:
      "`editorRef`, which `InsertIntoChatComposer` and `FocusChatComposer` take.",
  },
  value: behaviorOmission("`props.draft` and `props.revision`."),
  onChange: behaviorOmission("The `Edited` event."),
  triggers: behaviorOmission("`props.triggers` and `props.suggestions`."),
  debounceMs: behaviorOmission(
    "The app decides when a `Queried` event starts a search.",
  ),
  hasHistory: behaviorOmission("`props.hasHistory`."),
  isDisabled: behaviorOmission("`props.isDisabled`."),
  onPaste: behaviorOmission("The `AddedFiles` and `PastedText` events."),
  pasteAsToken: behaviorOmission(
    "`props.longPaste` and `props.longPasteLength`.",
  ),
  onFiles: behaviorOmission("The `AddedFiles` event."),
  onSubmit: behaviorOmission("The `Submitted` event."),
  onKeyDown: {
    rule: "kit-owns-it",
    reason: "The editor decides each key; `props.submitOnEnter` is its option.",
  },
} satisfies OmittedProps;

export type ChatEditorParts = Parameters<
  NonNullable<EditorOptions<never>["view"]>
>[0];

const badgeOf = <M>(h: Html.H<M>, { label, variant, icon }: ChatToken) =>
  withStyleX(elementOf(h, "span"), chipStyles.token).children(
    Badge(h, {
      label,
      variant,
      icon:
        icon === undefined
          ? undefined
          : Icon(h, { icon: icon as IconName, size: "xsm" }),
    }),
  );

const drawSegment = <M>(h: Html.H<M>, segment: ChatDraftSegment) =>
  segment._tag === "Text" ? segment.text : badgeOf(h, segment.token);

const surface = <M>(h: Html.H<M>, side: keyof typeof POPOVER_ENTRANCE) =>
  withStyleX(elementOf(h, "div"), [
    surfaceEdgeStyles.edgeWithFocusRing,
    popoverStyles.contentWrapper,
    popoverStyles.surface,
    popoverStyles.surfaceViewportFit,
    styles.surface,
    POPOVER_ENTRANCE[side],
  ]);

const suggestionList = <M, R>(
  h: Html.H<M>,
  editor: ChatEditorParts,
  look: ChatComposerInputLookProps<M, R>,
) => {
  const { shown } = editor;
  if (shown === undefined) return undefined;
  const row = (item: ChatSuggestion, index: number) =>
    editor
      .option(index)(
        withStyleX(elementOf(h, "div"), [
          menuStyles.item,
          index === shown.active && menuStyles.itemHighlighted,
        ]),
      )
      .key(item.id)
      .children(
        look.renderSuggestion?.(item) ??
          withStyleX(elementOf(h, "span"), menuStyles.itemLabel).children(
            item.label,
          ),
      );
  const groups: { readonly heading: string | undefined; rows: number[] }[] = [];
  for (const [index, { group }] of shown.items.entries()) {
    const last = groups.at(-1);
    if (last !== undefined && last.heading === group) last.rows.push(index);
    else groups.push({ heading: group, rows: [index] });
  }
  const rowsOf = (indexes: readonly number[]) =>
    indexes.flatMap((index) => {
      const item = shown.items[index];
      return item === undefined ? [] : [row(item, index)];
    });
  return editor
    .positioner(
      withStyleX(elementOf(h, "div"), [
        layerTextReset.reset,
        overlayPaddingReset.reset,
        popoverPositionerStyles.base,
      ]),
    )
    .children(
      editor.popup(surface(h, "top")).children(
        shown.text === undefined
          ? editor
              .list(
                withStyleX(
                  withThemeProps(elementOf(h, "div"), "trigger-menu", {}),
                  menuStyles.dropdown,
                ),
              )
              .children(
                ...groups.flatMap(({ heading, rows }) =>
                  heading === undefined
                    ? rowsOf(rows)
                    : elementOf(h, "div")
                        .key(`group-${heading}-${String(rows[0])}`)
                        .attr("role", "group")
                        .attr("aria-label", heading)
                        .children(
                          withStyleX(
                            elementOf(h, "div"),
                            menuStyles.groupHeading,
                          )
                            .attr("aria-hidden", "true")
                            .children(heading),
                          ...rowsOf(rows),
                        ),
                ),
              )
          : withStyleX(elementOf(h, "div"), [
              menuStyles.dropdown,
              menuStyles.message,
            ]).children(shown.text),
      ),
    );
};

const tokenCard = <M, R>(
  h: Html.H<M>,
  { card, expand, openSegment }: ChatEditorParts,
  look: ChatComposerInputLookProps<M, R>,
) => {
  if (openSegment?._tag !== "Token") return undefined;
  const { token, isPastedText } = openSegment;
  const div = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "div"), styled);
  const own = look.renderTokenCard?.(token);
  return card.portal(elementOf(h, "div"))?.children(
    card
      .positioner(
        div([
          layerTextReset.reset,
          overlayPaddingReset.reset,
          popoverPositionerStyles.base,
        ]),
      )
      .children(
        card
          .popup(
            surface(h, card.side === "bottom" ? "bottom" : "top").class(
              stylex.props(paddingStyles[3]).className,
            ),
          )
          .attr("aria-label", token.label)
          .children(
            isRenderable(own)
              ? own
              : div(cardStyles.preview).children(
                  div(cardStyles.previewText)
                    .attr("tabindex", "0")
                    .attr("role", "group")
                    .attr("aria-label", "Pasted text")
                    .children(token.value),
                  div(cardStyles.footer).children(
                    withStyleX(elementOf(h, "span"), cardStyles.meta).children(
                      token.label,
                    ),
                    isPastedText === true &&
                      card.initialFocus(
                        Button(h, {
                          label: "Expand",
                          variant: "ghost",
                          size: "sm",
                          element: expand(elementOf(h, "button")),
                        }),
                      ),
                  ),
                ),
          ),
      ),
  );
};

export const editorPropsOf = <M, R>(
  h: Html.H<M>,
  props: ChatComposerInputBehavior,
  look: Pick<ChatComposerInputLookProps<M, R>, "renderTokenCard">,
) => ({
  ...props,
  lookOf: chipLookOf(h),
  openableTokens:
    look.renderTokenCard === undefined ? ("pasted" as const) : ("all" as const),
});

export const drawChatEditor = <M, R = never>(
  h: Html.H<M>,
  editor: ChatEditorParts,
  options: ChatComposerInputLookProps<M, R> &
    Pick<ChatComposerInputOptions<M, R>, "props" | "editorRef">,
) => {
  const { draft, isDisabled, submitOnEnter } = options.props;
  const { shown, isReady } = editor;
  const maxHeight = styles.maxHeight(
    `${String((options.maxRows ?? MAX_ROWS) * LINE_HEIGHT)}px`,
  );
  const isEmpty = draft.segments.length === 0;
  const leaf = withStyleX(elementOf(h, "div"), [
    stylex.defaultMarker(),
    styles.editable,
    maxHeight,
  ])
    .attr("aria-label", options.label ?? "Message input")
    .attr("aria-placeholder", options.placeholder)
    .attr(
      "enterkeyhint",
      options.enterKeyHint ?? (submitOnEnter === "never" ? "enter" : "send"),
    );
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "chat-composer-input", {}),
    [styles.root, isDisabled === true && styles.disabled, options.xstyle],
  ).children(
    editor.card.finalFocus(
      editor.editor(
        options.editorRef === undefined ? leaf : leaf.ref(options.editorRef),
      ),
    ),
    withStyleX(elementOf(h, "div"), [
      styles.placeholder,
      !isReady && isEmpty && styles.placeholderShown,
    ])
      .attr("aria-hidden", "true")
      .children(options.placeholder),
    !isReady &&
      !isEmpty &&
      withStyleX(elementOf(h, "div"), [styles.editable, maxHeight])
        .key("preview")
        .attr("aria-hidden", "true")
        .children(draft.segments.map((segment) => drawSegment(h, segment))),
    editor.anchor(withStyleX(elementOf(h, "span"), styles.anchor)),
    VisuallyHidden(h).attr("role", "status").children(shown?.text),
    suggestionList(h, editor, options),
    tokenCard(h, editor, options),
  );
};

/** A chat's text box on its own, for an app that draws its own frame. */
export const ChatComposerInput = <M, R = never>(
  h: Html.H<M>,
  options: ChatComposerInputOptions<M, R>,
): View.Child<M, Types.NoInfer<R>> =>
  ChatEditor(h, {
    ...(options.key === undefined ? {} : { key: options.key }),
    props: editorPropsOf(h, options.props, options),
    onEmit: options.onEmit,
    view: (editor) => editor.dropArea(drawChatEditor(h, editor, options)),
  });
