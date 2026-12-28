// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChatComposer`, its look ported from Astryx 0.7.35
 * `Chat/ChatComposer.tsx`: the frame around a chat's text box, with places for
 * a drawer, actions and a status, and a button that sends or stops. The styles
 * are copied, since Astryx keeps them private.
 *
 * It draws its own text box, so it takes `ChatComposerInput`'s `props`, events
 * and look rather than an input as a slot. The app clears the draft on
 * `Submitted`.
 *
 * - A file can be dropped anywhere on the composer, drawer included.
 * - A press on the send button leaves focus in the text box, so a phone's
 *   keyboard stays up. While there is nothing to send the button stays
 *   focusable.
 * - A disabled composer still stops an answer.
 */

import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  shadowVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Predicate from "effect/Predicate";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  type ChatComposerInputLookProps,
  ChatComposerInputOmittedProps,
  type ChatComposerInputOptions,
  type ChatEditorParts,
  drawChatEditor,
  editorPropsOf,
} from "./ChatComposerInput.ts";
import { ChatEditor } from "./chatEditor.ts";
import type { ChatDensity } from "./chatMessageLook.ts";
import { ChatSendButton } from "./ChatSendButton.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export * from "./ChatComposerInput.ts";

const REDUCED_MOTION = "@media (prefers-reduced-motion: reduce)";
const FORCED_COLORS = "@media (forced-colors: active)";

// Forced colors replace a status fill with Canvas, so an edge keeps its shape.
const FORCED_EDGE = {
  outlineWidth: { default: null, [FORCED_COLORS]: "1px" },
  outlineStyle: { default: null, [FORCED_COLORS]: "solid" },
  outlineColor: { default: null, [FORCED_COLORS]: "CanvasText" },
  outlineOffset: { default: null, [FORCED_COLORS]: "-1px" },
} as const;

// Copied from Astryx 0.7.35 `Chat/ChatComposer.tsx`.
const styles = stylex.create({
  root: {
    position: "relative",
    zIndex: 0,
    isolation: "isolate",
    display: "flex",
    flexDirection: "column",
    "--_chat-composer-radius": radiusVars["--radius-chat"],
    "--_chat-composer-padding": spacingVars["--spacing-3"],
    // Buttons follow the frame's curve, and are never squarer than elsewhere.
    "--_button-radius": `max(${radiusVars["--radius-element"]}, calc(var(--_chat-composer-radius) - var(--_chat-composer-padding)))`,
  },
  rootDisabled: {
    opacity: 0.6,
    pointerEvents: "none",
  },
  body: {
    position: "relative",
    zIndex: 2,
    display: "flex",
    flexDirection: "column",
    padding: "var(--_chat-composer-padding)",
    gap: spacingVars["--spacing-2"],
    borderRadius: "var(--_chat-composer-radius)",
    backgroundColor: colorVars["--color-background-popover"],
    cursor: "text",
    transitionProperty: "box-shadow, border-color",
    transitionTimingFunction: easeVars["--ease-standard"],
    transitionDuration: {
      default: durationVars["--duration-fast"],
      [REDUCED_MOTION]: "0s",
      "@media (pointer: coarse)": "0s",
    },
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacingVars["--spacing-2"],
    minHeight: "28px",
  },
  headerLeft: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
  },
  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    marginInlineStart: "auto",
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
  },
  inputArea: {
    display: "flex",
    flexDirection: "column",
  },
  footer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacingVars["--spacing-2"],
    minHeight: "32px",
  },
  footerLeft: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    minWidth: 0,
  },
  footerRight: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    flexShrink: 0,
  },
  // Lets Stop be pressed in a disabled composer, and `sendActions` with it, as
  // Astryx's does.
  interruptible: {
    pointerEvents: "auto",
  },
  statusBar: {
    position: "relative",
    zIndex: 0,
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-4"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontFamily: typographyVars["--font-family-body"],
  },
  statusTop: {
    paddingBlockStart: "var(--_chat-composer-padding)",
    paddingBlockEnd:
      "calc(var(--_chat-composer-padding) + var(--_chat-composer-radius))",
    marginBlockEnd: "calc(-1 * var(--_chat-composer-radius))",
    borderStartStartRadius: "var(--_chat-composer-radius)",
    borderStartEndRadius: "var(--_chat-composer-radius)",
  },
  statusBottom: {
    paddingBlockStart:
      "calc(var(--_chat-composer-padding) + var(--_chat-composer-radius))",
    paddingBlockEnd: "var(--_chat-composer-padding)",
    marginBlockStart: "calc(-1 * var(--_chat-composer-radius))",
    borderEndStartRadius: "var(--_chat-composer-radius)",
    borderEndEndRadius: "var(--_chat-composer-radius)",
  },
  draggedOver: {
    outlineWidth: "2px",
    outlineStyle: "dashed",
    outlineColor: colorVars["--color-accent"],
    outlineOffset: "-2px",
  },
  flatKeyboardFocus: {
    boxShadow: "none",
  },
  compact: {
    "--_chat-composer-padding": spacingVars["--spacing-2"],
    gap: spacingVars["--spacing-1"],
  },
});

const statusStyles = stylex.create({
  error: {
    backgroundColor: colorVars["--color-error-muted"],
    color: colorVars["--color-on-error-muted"],
    ...FORCED_EDGE,
  },
  warning: {
    backgroundColor: colorVars["--color-warning-muted"],
    color: colorVars["--color-on-warning-muted"],
    ...FORCED_EDGE,
  },
});

const HOVER = ':hover:where(:not(:disabled,[aria-disabled="true"]))';
const HOVER_WITHOUT_FOCUS =
  ':hover:not(:focus-within):where(:not(:disabled,[aria-disabled="true"]))';
// Focus is in the frame, and no control but the text box shows its own ring.
const FOCUS_WITHOUT_CONTROL_RING =
  ":focus-within:not(:has(:focus-visible:not([contenteditable])))";

// Copied from Astryx 0.7.35 `Chat/ChatComposer.tsx`.
const elevationStyles = stylex.create({
  low: {
    boxShadow: {
      default: shadowVars["--shadow-low"],
      [HOVER]: {
        default: null,
        "@media (hover: hover)": shadowVars["--shadow-med"],
      },
      ":focus-within": shadowVars["--shadow-med"],
    },
  },
  none: {
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderColor: {
      default: colorVars["--color-border-control"],
      ":focus-within": colorVars["--color-accent"],
    },
    // The border is drawn inside the padding, so both elevations measure alike.
    padding: `calc(var(--_chat-composer-padding) - ${borderVars["--border-width"]})`,
    boxShadow: {
      default: "none",
      [HOVER_WITHOUT_FOCUS]: {
        default: null,
        "@media (hover: hover)": `inset 0px 0px 0px 2px color-mix(in srgb, ${colorVars["--color-border-control"]} 30%, transparent)`,
      },
      [FOCUS_WITHOUT_CONTROL_RING]: `inset 0px 0px 0px 2px ${colorVars["--color-accent-muted"]}`,
    },
  },
});

export interface ChatComposerStatus {
  readonly type: "error" | "warning";
  readonly message: string;
}

export type ChatSendParts = Pick<ChatEditorParts, "send" | "stop" | "canSend">;

export interface ChatComposerLookProps<
  M,
  R = never,
> extends ChatComposerInputLookProps<M, R> {
  /** `balanced` by default. */
  readonly density?: ChatDensity | undefined;
  /** A shadow, `low` by default, or `none` for a border. */
  readonly elevation?: "low" | "none" | undefined;
  /** Shows the stop button in place of the send button. */
  readonly isStopShown?: boolean | undefined;
  /** Drawn above, tucked under the frame: a `ChatComposerDrawer`. */
  readonly drawer?: View.Input<M, R> | undefined;
  /** Drawn above the text at the start, and `headerContext` at the end. */
  readonly headerActions?: View.Input<M, R> | undefined;
  readonly headerContext?: View.Input<M, R> | undefined;
  /**
   * Drawn below the text at the start. As a function it takes `attach`, which
   * makes a button open the file picker:
   * `({ attach }) => IconButton(h, { element: attach(h.button), … })`.
   */
  readonly footerActions?:
    | View.Input<M, R>
    | ((parts: Pick<ChatEditorParts, "attach">) => View.Input<M, R>)
    | undefined;
  /** Drawn before the send button. */
  readonly sendActions?: View.Input<M, R> | undefined;
  /**
   * Draws the send button, such as one with another icon:
   * `({ send }) => ChatSendButton(h, { element: send(h.button), sendIcon })`.
   */
  readonly sendButton?:
    | ((parts: ChatSendParts) => View.Input<M, R>)
    | undefined;
  /** Shown on a bar along the frame, and announced. */
  readonly status?: ChatComposerStatus | undefined;
  /** `bottom` by default. */
  readonly statusPosition?: "top" | "bottom" | undefined;
}

export interface ChatComposerOptions<M, R = never>
  extends
    ChatComposerLookProps<M, R>,
    Pick<
      ChatComposerInputOptions<M, R>,
      "key" | "props" | "onEmit" | "editorRef"
    > {}

const { value, onChange, isDisabled } = ChatComposerInputOmittedProps;

export const ChatComposerOmittedProps = {
  value,
  onChange,
  isDisabled,
  onSubmit: { rule: "kit-owns-it", reason: "The `Submitted` event." },
  onStop: { rule: "kit-owns-it", reason: "The `Stopped` event." },
  input: {
    rule: "out-of-scope",
    reason:
      "The composer draws its own text box and takes its options; an app with another draws its own frame.",
  },
} satisfies OmittedProps;

/**
 * A live region that arrives with its text is not announced reliably, so both
 * are always there.
 */
const statusBar = <M>(
  h: Html.H<M>,
  status: ChatComposerStatus | undefined,
  position: "top" | "bottom",
) =>
  (["error", "warning"] as const).map((type) =>
    elementOf(h, "div")
      .key(`status-${type}`)
      .attr("role", type === "error" ? "alert" : "status")
      .children(
        status?.type === type &&
          withStyleX(elementOf(h, "div"), [
            styles.statusBar,
            position === "top" ? styles.statusTop : styles.statusBottom,
            statusStyles[type],
          ]).children(Icon(h, { icon: type, size: "md" }), status.message),
      ),
  );

/** A chat's text box in its frame, with its actions. */
export const ChatComposer = <M, R = never>(
  h: Html.H<M>,
  options: ChatComposerOptions<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const {
    density = "balanced",
    elevation = "low",
    isStopShown = false,
    statusPosition = "bottom",
    footerActions,
    headerActions,
    headerContext,
    status,
    xstyle,
    ...input
  } = options;
  const isOff = options.props.isDisabled === true;
  const div = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "div"), styled);
  const defaultButton = ({ send, stop }: ChatEditorParts) =>
    ChatSendButton(h, {
      isStopShown,
      element: (isStopShown ? stop : send)(elementOf(h, "button")),
    });
  return ChatEditor(h, {
    ...(options.key === undefined ? {} : { key: options.key }),
    props: editorPropsOf(h, options.props, options),
    onEmit: options.onEmit,
    view: (editor) =>
      editor
        .dropArea(
          withStyleX(
            withThemeProps(elementOf(h, "div"), "chat-composer", { density }),
            [styles.root, isOff && styles.rootDisabled],
          ),
        )
        .children(
          statusPosition === "top" && statusBar(h, status, "top"),
          options.drawer,
          editor
            .focusArea(
              div([
                styles.body,
                elevationStyles[elevation],
                editor.hasKeyboardFocus && focusOutlineStyles.focusWithin,
                editor.hasKeyboardFocus &&
                  elevation === "none" &&
                  styles.flatKeyboardFocus,
                density === "compact" && styles.compact,
                editor.isDraggedOver && styles.draggedOver,
                xstyle,
              ]),
            )
            .key("body")
            .children(
              (isRenderable(headerActions) || isRenderable(headerContext)) &&
                div(styles.header).children(
                  div(styles.headerLeft).children(headerActions),
                  div(styles.headerRight).children(headerContext),
                ),
              div(styles.inputArea).children(drawChatEditor(h, editor, input)),
              div(styles.footer).children(
                div(styles.footerLeft).children(
                  Predicate.isFunction(footerActions)
                    ? footerActions(editor)
                    : footerActions,
                ),
                div([
                  styles.footerRight,
                  isOff && isStopShown && styles.interruptible,
                ]).children(
                  options.sendActions,
                  options.sendButton?.(editor) ?? defaultButton(editor),
                ),
              ),
            ),
          statusPosition === "bottom" && statusBar(h, status, "bottom"),
        ),
  });
};
