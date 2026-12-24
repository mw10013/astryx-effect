// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Dialog` and `DialogHeader`, ported from Astryx 0.7.23
 * `Dialog/Dialog.tsx` and `Dialog/DialogHeader.tsx` to Effect UI view
 * functions over the kit's `Dialog` and `AlertDialog`. The padding is
 * Astryx's own `container()`; the dialog's and the header's styles, the
 * layer resets Astryx keeps private are copied; the `close` glyph is
 * `Icon`'s name.
 *
 * The behavior props, `key`, `props` and `onEmit`, and the parts the content
 * draws with are the kit's, as `effect/ui/kit/Dialog` and
 * `effect/ui/kit/AlertDialog` document them. The look props keep Astryx's
 * names. Astryx's `<dialog>` is the kit's popup, in the top layer, over a
 * backdrop that stands for `::backdrop`; the popup keeps the native modal
 * dialog's box, fixed to the viewport and centered by `margin: auto`. The
 * kit's focus and dismissal rules stand: focus moves to the kit's
 * `initialFocus` part or the first control, and returns where it came from
 * on close; a dialog closes when the caller changes `open` after
 * `RequestedClose`. Under a header with a close button, focus with no
 * `initialFocus` part moves to the popup, which the title names. Astryx
 * focuses the title there. A dialog with `topLayer: false` draws in place, in
 * Astryx's inline wrapper, with no backdrop.
 *
 * Left out: the entrance's direction from the trigger (it rises from below,
 * Astryx's direction when nothing opened it) and the settled open of a dialog
 * present on page load; the touch entrance hold, `ModalAnnounceProvider` and
 * the focus repair Astryx runs on removal; the corner variables a full-bleed
 * child reads; the title's `tabIndex` and autofocus. `Dialog` takes no
 * `purpose: 'required'`: draw `AlertDialog`, a `role="alertdialog"` whose
 * caller refuses the Escape close.
 */

import type { ButtonVariant } from "@astryxdesign/core/Button";
import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import {
  container,
  type SpacingToken,
} from "@astryxdesign/core/Layout/container.stylex";
import {
  containerPaddingBlockEndVarStyles,
  containerPaddingBlockStartVarStyles,
  containerPaddingInlineVarStyles,
  overlayPaddingReset,
  paddingStyles,
  spacingStepToToken,
} from "@astryxdesign/core/Layout/padding.stylex";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import {
  colorStyles,
  displayStyles,
  sizeByLevelStyles,
} from "@astryxdesign/core/Text/text.stylex";
import {
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  shadowVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitAlertDialog from "effect/ui/kit/AlertDialog";
import * as KitDialog from "effect/ui/kit/Dialog";
import * as View from "effect/ui/View";

import { Button } from "./Button.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LayoutHeader } from "./Layout.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { Text } from "./Text.ts";
import { Tooltip } from "./Tooltip.ts";

export type DialogVariant = "standard" | "fullscreen";

/** The kit dialog's parts, which a dialog's content draws its title with. */
export type DialogParts = KitAlertDialog.AlertDialogParts;

/**
 * A static place on screen. `start` and `end` are logical, so they mirror
 * under right-to-left.
 */
export interface DialogPosition {
  readonly top?: number | string | undefined;
  readonly bottom?: number | string | undefined;
  readonly start?: number | string | undefined;
  readonly end?: number | string | undefined;
}

const enterDirectional = stylex.keyframes({
  from: {
    opacity: 0,
    transform:
      "translate(var(--dialog-dir-x, 0px), var(--dialog-dir-y, 16px)) scale(0.95)",
  },
  to: { opacity: 1, transform: "translate(0, 0) scale(1)" },
});

const enterFullscreen = stylex.keyframes({
  from: { opacity: 0 },
  to: { opacity: 1 },
});

const SP4 = spacingVars["--spacing-4"];
const SAFE_BLOCK_START = `var(--astryx-dialog-padding-block-start, var(--astryx-dialog-padding, max(${SP4}, env(safe-area-inset-top, 0px))))`;
const SAFE_BLOCK_END = `var(--astryx-dialog-padding-block-end, var(--astryx-dialog-padding, max(${SP4}, env(safe-area-inset-bottom, 0px))))`;
const SAFE_INLINE_START_LTR = `var(--astryx-dialog-padding-inline-start, var(--astryx-dialog-padding-inline, var(--astryx-dialog-padding, max(${SP4}, env(safe-area-inset-left, 0px)))))`;
const SAFE_INLINE_START_RTL = `var(--astryx-dialog-padding-inline-start, var(--astryx-dialog-padding-inline, var(--astryx-dialog-padding, max(${SP4}, env(safe-area-inset-right, 0px)))))`;
const SAFE_INLINE_END_LTR = `var(--astryx-dialog-padding-inline-end, var(--astryx-dialog-padding-inline, var(--astryx-dialog-padding, max(${SP4}, env(safe-area-inset-right, 0px)))))`;
const SAFE_INLINE_END_RTL = `var(--astryx-dialog-padding-inline-end, var(--astryx-dialog-padding-inline, var(--astryx-dialog-padding, max(${SP4}, env(safe-area-inset-left, 0px)))))`;

// Copied from Astryx 0.7.23 `Dialog/Dialog.tsx`, with the native modal
// `<dialog>`'s user-agent box in `modal`.
const styles = stylex.create({
  modal: {
    inset: 0,
    overflow: "auto",
  },
  dialog: {
    position: "fixed",
    margin: "auto",
    padding: 0,
    borderWidth: { default: 0, "@media (forced-colors: active)": 1 },
    borderStyle: { default: "none", "@media (forced-colors: active)": "solid" },
    borderColor: {
      default: null,
      "@media (forced-colors: active)": "CanvasText",
    },
    backgroundColor: colorVars["--color-background-surface"],
    color: colorVars["--color-text-primary"],
    "--_dialog-radius": radiusVars["--radius-container"],
    borderRadius: "var(--_dialog-radius)",
    boxShadow: shadowVars["--shadow-high"],
    display: "flex",
    flexDirection: "column",
    height: "fit-content",
    overscrollBehavior: "contain",
    opacity: 1,
    animationName: {
      default: enterDirectional,
      "@media (prefers-reduced-motion: reduce) and (pointer: coarse)":
        enterFullscreen,
      "@media (prefers-reduced-motion: reduce) and (not (pointer: coarse))":
        "none",
    },
    animationDuration: {
      default: `calc(${durationVars["--duration-medium-max"]} * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce) and (pointer: coarse)": "200ms",
    },
    animationTimingFunction: {
      default: easeVars["--ease-standard"],
      "@media (prefers-reduced-motion: reduce) and (pointer: coarse)":
        "cubic-bezier(0.42, 0, 0.58, 1)",
    },
    animationFillMode: "backwards",
  },
  backdrop: {
    position: "fixed",
    inset: 0,
    backgroundColor: colorVars["--color-overlay"],
  },
  fullscreen: {
    width: "100dvw",
    height: "100dvh",
    maxWidth: "100dvw",
    maxHeight: "100dvh",
    "--_dialog-radius": "0px",
    borderRadius: 0,
    borderWidth: 0,
    margin: 0,
    inset: 0,
  },
  fullscreenOpen: {
    animationName: {
      default: enterFullscreen,
      "@media (prefers-reduced-motion: reduce) and (not (pointer: coarse))":
        "none",
    },
  },
  fullscreenSafeArea: {
    paddingBlockStart: SAFE_BLOCK_START,
    paddingBlockEnd: SAFE_BLOCK_END,
    paddingInlineStart: {
      default: SAFE_INLINE_START_LTR,
      ':is([dir="rtl"] *)': SAFE_INLINE_START_RTL,
    },
    paddingInlineEnd: {
      default: SAFE_INLINE_END_LTR,
      ':is([dir="rtl"] *)': SAFE_INLINE_END_RTL,
    },
  },
  openingFocus: {
    outline: "none",
  },
  inner: {
    display: "flex",
    flexDirection: "column",
    flex: "1 1 auto",
    minHeight: 0,
    overflow: "hidden",
    borderRadius: "inherit",
  },
  inlineWrapper: {
    padding: 0,
    backgroundColor: colorVars["--color-background-surface"],
    "--_dialog-radius": radiusVars["--radius-container"],
    borderRadius: "var(--_dialog-radius)",
    boxShadow: shadowVars["--shadow-high"],
    borderWidth: { default: 0, "@media (forced-colors: active)": "1px" },
    borderStyle: { default: "none", "@media (forced-colors: active)": "solid" },
    borderColor: {
      default: null,
      "@media (forced-colors: active)": "CanvasText",
    },
    display: "flex",
    flexDirection: "column",
    height: "fit-content",
    overscrollBehavior: "contain",
  },
});

// Copied from Astryx 0.7.23 `Layer/layerStructureReset.stylex.ts`.
export const layerStructureReset = stylex.create({
  reset: {
    "--step-connector-gap": "initial",
    "--_astryx-text-overflow-wrap": "initial",
  },
});

/**
 * Astryx's `DialogPurpose` without `required`, which blocks Escape too: the
 * kit's `AlertDialog` draws that, and its caller refuses the Escape close.
 */
export type DialogPurpose = "form" | "info";

const GUTTER = spacingVars["--spacing-4"];
const MAX_WIDTH = `min(100%, calc(100dvw - ${GUTTER} - ${GUTTER}))`;

const cssSize = (value: number | string) =>
  typeof value === "number" ? `${String(value)}px` : value;

/** The props that draw the dialog, with Astryx's names and values. */
export interface DialogLookProps<M> {
  /** The preferred width, 400 by default. Numbers are pixels. */
  readonly width?: number | string | undefined;
  /** `75dvh` by default. Numbers are pixels. */
  readonly maxHeight?: number | string | undefined;
  /** A static place on screen; centered when left out. */
  readonly position?: DialogPosition | undefined;
  /** `standard` by default; `fullscreen` fills the viewport. */
  readonly variant?: DialogVariant | undefined;
  /** The padding inside the dialog, on the spacing scale; the theme's when left out. */
  readonly padding?: SpacingStep | undefined;
  /**
   * How the dialog dismisses, `info` by default: `info` closes on Escape and
   * a press outside, `form` on Escape only, the kit's
   * `disablePointerDismissal`. Astryx's `required` is `AlertDialog`, whose
   * caller refuses the `escape-key` close.
   */
  readonly purpose?: DialogPurpose | undefined;
  /**
   * The caller's `h.div` for the popup, to set an attribute or a handler on
   * it, such as a keydown that hears keys while the popup itself has focus.
   * `h.div` when left out.
   */
  readonly element?: ElementOf<M, "div"> | undefined;
  /** StyleX styles merged after the dialog's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit `Dialog`'s `key`, `props` and `onEmit`. */
export type DialogProps<M> = DialogLookProps<M> &
  Pick<
    View.Child.Options<KitDialog.DialogProps, KitDialog.DialogEvents, M>,
    "key" | "props" | "onEmit"
  >;

/** The kit `AlertDialog`'s `key`, `props` and `onEmit`. */
export type AlertDialogProps<M> = Omit<DialogLookProps<M>, "purpose"> &
  Pick<
    View.Child.Options<
      KitAlertDialog.AlertDialogProps,
      KitDialog.DialogEvents,
      M
    >,
    "key" | "props" | "onEmit"
  >;

export const DialogOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument draws the content from the kit's parts.",
  },
  isOpen: { rule: "kit-owns-it", reason: "The kit's `props.open`." },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedOpen` and `RequestedClose` events.",
  },
  isInline: {
    rule: "kit-owns-it",
    reason: "The kit's `props.topLayer: false`.",
  },
} satisfies OmittedProps;

/**
 * The container padding of a dialog's or a drawer's content area: the theme's
 * `padding` on `kind` when `padding` is left out, else the step.
 */
export const overlayContainer = (
  kind: "dialog" | "drawer",
  padding: SpacingStep | undefined,
  maxHeight?: string,
) => {
  const token = spacingStepToToken[padding ?? 4] as SpacingToken;
  const ownPadding = padding !== undefined && padding !== 4;
  const containerMaxHeight = maxHeight === undefined ? {} : { maxHeight };
  return [
    ...container(
      padding === undefined
        ? { useThemeDefault: kind, ...containerMaxHeight }
        : {
            paddingInnerX: token,
            paddingInnerY: token,
            paddingOuterX: token,
            paddingOuterY: token,
            ...containerMaxHeight,
          },
    ),
    ownPadding && paddingStyles[padding],
    ownPadding && containerPaddingInlineVarStyles[padding],
    ownPadding && containerPaddingBlockStartVarStyles[padding],
    ownPadding && containerPaddingBlockEndVarStyles[padding],
  ];
};

const partsWithCloseHeader = new WeakSet<object>();

/**
 * What `view` draws from the kit's `parts`, and whether focus opens on the
 * popup: a header drew a close button and nothing marked `initialFocus`.
 */
export const drawContent = <
  M,
  P extends { readonly initialFocus: DialogParts["initialFocus"] },
>(
  parts: P,
  view: (parts: P) => View.Content<M>,
) => {
  let isMarked = false;
  const tracked: P = {
    ...parts,
    initialFocus: View.wrapPart(
      parts.initialFocus,
      <B extends View.PartTarget<string>>(element: B) => {
        isMarked = true;
        return parts.initialFocus(element);
      },
    ),
  };
  const content = view(tracked);
  return {
    content,
    focusesPopup: partsWithCloseHeader.has(tracked) && !isMarked,
  };
};

const drawDialog = <M>(
  h: Html.H<M>,
  look: DialogLookProps<M>,
  isInline: boolean,
  view: (dialog: DialogParts) => View.Content<M>,
) => {
  const variant = look.variant ?? "standard";
  const isFullscreen = variant === "fullscreen";
  const { padding } = look;
  const maxHeight = isFullscreen
    ? undefined
    : cssSize(look.maxHeight ?? "75dvh");
  const sizing = isFullscreen
    ? {}
    : {
        width: cssSize(look.width ?? 400),
        "max-width": MAX_WIDTH,
        "max-height": maxHeight,
      };
  const position =
    look.position === undefined || isFullscreen
      ? {}
      : {
          margin: "0",
          top: cssSize(look.position.top ?? "auto"),
          bottom: cssSize(look.position.bottom ?? "auto"),
          "inset-inline-start": cssSize(look.position.start ?? "auto"),
          "inset-inline-end": cssSize(look.position.end ?? "auto"),
        };
  return (dialog: DialogParts) => {
    const portal = dialog.portal(h.div);
    if (portal === undefined) return h.div();
    const { content, focusesPopup } = drawContent(dialog, view);
    const inner = withStyleX(elementOf(h, "div"), [
      styles.inner,
      ...overlayContainer("dialog", padding, maxHeight),
      isFullscreen && padding === undefined && styles.fullscreenSafeArea,
    ]).children(content);
    const popup = dialog
      .popup(
        withStyleX(
          withThemeProps(look.element ?? elementOf(h, "div"), "dialog", {
            variant,
          }),
          isInline
            ? [
                layerTextReset.reset,
                layerStructureReset.reset,
                styles.inlineWrapper,
                overlayPaddingReset.reset,
                isFullscreen && styles.fullscreen,
                look.xstyle,
              ]
            : [
                focusesPopup
                  ? styles.openingFocus
                  : focusOutlineStyles.focusVisible,
                layerTextReset.reset,
                layerStructureReset.reset,
                styles.modal,
                styles.dialog,
                overlayPaddingReset.reset,
                isFullscreen && styles.fullscreen,
                isFullscreen && styles.fullscreenOpen,
                look.xstyle,
              ],
          { ...sizing, ...position },
        ),
      )
      .children(inner);
    return h.div(
      portal.children(
        !isInline &&
          dialog.backdrop(withStyleX(elementOf(h, "div"), styles.backdrop)),
        focusesPopup ? dialog.initialFocus(popup) : popup,
      ),
    );
  };
};

/**
 * The kit's `Dialog` with Astryx's look. `view` draws its content, usually a
 * `Layout` with a `DialogHeader`, from the kit's parts.
 */
export const Dialog = <M>(
  h: Html.H<M>,
  props: DialogProps<M>,
  view: (dialog: DialogParts) => View.Content<M>,
) =>
  KitDialog.Dialog(h, {
    key: props.key,
    props:
      props.purpose === "form"
        ? { ...props.props, disablePointerDismissal: true }
        : props.props,
    onEmit: props.onEmit,
    view: drawDialog(h, props, props.props.topLayer === false, view),
  });

/**
 * The kit's `AlertDialog` with Astryx's `Dialog` look: a modal
 * `role="alertdialog"` that a press outside does not ask to close. Not
 * Astryx's `AlertDialog`, whose title and buttons are fixed props; `view`
 * draws the content from the kit's parts, as for `Dialog`.
 */
export const AlertDialog = <M>(
  h: Html.H<M>,
  props: AlertDialogProps<M>,
  view: (dialog: DialogParts) => View.Content<M>,
) =>
  KitAlertDialog.AlertDialog(h, {
    key: props.key,
    props: props.props,
    onEmit: props.onEmit,
    view: drawDialog(h, props, false, view),
  });

const TITLE_OFFSET = "--_dialog-header-title-offset";
const END_OFFSET = "--_dialog-header-end-offset";
const ROW_OFFSET = `min(var(${TITLE_OFFSET}), var(${END_OFFSET}), 0px)`;

// Copied from Astryx 0.7.23 `Dialog/DialogHeader.tsx`.
const headerStyles = stylex.create({
  container: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacingVars["--spacing-3"],
    [TITLE_OFFSET]: `calc(${sizeVars["--size-element-md"]} / 2 - ${spacingVars["--spacing-2"]} - ${typeScaleVars["--text-heading-2-size"]} * ${typeScaleVars["--text-heading-2-leading"]} / 2)`,
    [END_OFFSET]: "0px",
    marginBlock: ROW_OFFSET,
  },
  endBlockEdgeCompensation: {
    [END_OFFSET]: `calc(-1 * ${spacingVars["--spacing-2"]})`,
  },
  endInlineEdgeCompensation: {
    marginInlineEnd: `calc(-1 * ${spacingVars["--spacing-2"]})`,
  },
  titleWrapper: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0"],
    flex: 1,
    minWidth: 0,
    marginBlock: `calc(var(${TITLE_OFFSET}) - ${ROW_OFFSET})`,
  },
  titleFocusable: {
    outline: "none",
  },
  actions: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    flexShrink: 0,
  },
  startSlot: {
    marginBlock: `calc(0px - ${ROW_OFFSET})`,
  },
  endSlot: {
    marginBlock: `calc(var(${END_OFFSET}) - ${ROW_OFFSET})`,
  },
});

export interface DialogHeaderProps<M> {
  /** The title, which names the dialog. */
  readonly title: View.Content<M> | string;
  /** Drawn under the title in smaller secondary text; describes the dialog. */
  readonly subtitle?: View.Content<M> | string | undefined;
  /** Draws a close button, the kit's `close` part. */
  readonly hasClose?: boolean | undefined;
  /** Drawn before the title, such as a back button. */
  readonly startContent?: View.Content<M> | undefined;
  /** Drawn after the title, before the close button. */
  readonly endContent?: View.Content<M> | undefined;
  /** The axes the end slot's edge compensation takes; set by the close button when left out. */
  readonly endContentEdgeCompensation?: "inline" | "block" | "all" | undefined;
  /** A border under the header. */
  readonly hasDivider?: boolean | undefined;
}

export const DialogHeaderOmittedProps = {
  onOpenChange: {
    rule: "kit-owns-it",
    reason:
      "The close button is the kit's `close` part, which emits `RequestedClose`; `hasClose` draws it.",
  },
} satisfies OmittedProps;

const isDrawn = (content: unknown) =>
  content !== undefined &&
  content !== null &&
  content !== false &&
  content !== "";

/** What a header names and closes its dialog or drawer with. */
export interface OverlayHeaderParts<M> {
  /** The `dialog` or `drawer` the caller's view got. */
  readonly owner: object;
  readonly kind: "dialog" | "drawer";
  readonly title: (title: ElementOf<M, "h2">) => ElementOf<M, "h2">;
  readonly subtitle: (subtitle: ElementOf<M, "p">) => ElementOf<M, "p">;
  readonly close: ElementOf<M, "button">;
}

/**
 * A dialog's or a drawer's header, in a `LayoutHeader`, with the theme's
 * `astryx-<kind>-header` targets. Returns the header's root builder.
 */
export const overlayHeader = <M>(
  h: Html.H<M>,
  parts: OverlayHeaderParts<M>,
  props: DialogHeaderProps<M>,
): ElementOf<M, "div"> => {
  const { kind } = parts;
  const hasClose = props.hasClose === true;
  if (hasClose) partsWithCloseHeader.add(parts.owner);
  const hasEnd = isDrawn(props.endContent) || hasClose;
  const compensation = props.endContentEdgeCompensation;
  const compensateBlock =
    compensation === undefined
      ? hasClose
      : compensation === "block" || compensation === "all";
  const compensateInline =
    compensation === undefined
      ? hasClose
      : compensation === "inline" || compensation === "all";
  return LayoutHeader(
    h,
    { hasDivider: props.hasDivider },
    withStyleX(withThemeProps(elementOf(h, "div"), `${kind}-header`, {}), [
      headerStyles.container,
      compensateBlock && hasEnd && headerStyles.endBlockEdgeCompensation,
    ]).children(
      isDrawn(props.startContent) &&
        withStyleX(
          withThemeProps(
            elementOf(h, "div"),
            `${kind}-header-start-content`,
            {},
          ),
          [headerStyles.actions, headerStyles.startSlot],
        ).children(props.startContent),
      withStyleX(
        withThemeProps(elementOf(h, "div"), `${kind}-header-title-block`, {}),
        headerStyles.titleWrapper,
      ).children(
        parts
          .title(
            withStyleX(
              withThemeProps(elementOf(h, "h2"), "heading", {
                level: 2,
                color: "primary",
              }),
              [
                colorStyles.primary,
                sizeByLevelStyles[2],
                displayStyles.block,
                headerStyles.titleFocusable,
              ],
            ),
          )
          .children(props.title),
        isDrawn(props.subtitle) &&
          parts
            .subtitle(
              Text(h, {
                type: "body",
                size: "sm",
                color: "secondary",
                as: "p",
              }),
            )
            .children(props.subtitle),
      ),
      hasEnd &&
        withStyleX(
          withThemeProps(elementOf(h, "div"), `${kind}-header-end-content`, {}),
          [
            headerStyles.actions,
            headerStyles.endSlot,
            compensateBlock && headerStyles.endBlockEdgeCompensation,
            compensateInline && headerStyles.endInlineEdgeCompensation,
          ],
        ).children(
          props.endContent,
          hasClose &&
            Tooltip(h, {
              key: "close",
              content: "Close",
              view: (tooltip) =>
                Button(h, {
                  label: "Close",
                  tooltip: tooltip.trigger,
                  variant: "ghost" satisfies ButtonVariant,
                  icon: Icon(h, { icon: "close", size: "sm" }),
                  isIconOnly: true,
                  element: parts.close,
                }),
            }),
        ),
    ),
  );
};

/**
 * A dialog's header, in a `LayoutHeader`: the title, its subtitle, and a close
 * button. `dialog` is the kit's parts `Dialog` hands its view, so the title
 * names the dialog and the close button is its `close` part. Returns the
 * header's root builder.
 */
export const DialogHeader = <M>(
  h: Html.H<M>,
  dialog: DialogParts,
  props: DialogHeaderProps<M>,
): ElementOf<M, "div"> =>
  overlayHeader(
    h,
    {
      kind: "dialog",
      owner: dialog,
      title: (title) => dialog.title(title),
      subtitle: (subtitle) => dialog.description(subtitle),
      close: dialog.close(h.button),
    },
    props,
  );
