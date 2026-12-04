// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Dialog` and `DialogHeader`, ported from Astryx 0.7.17
 * `Dialog/Dialog.tsx` and `Dialog/DialogHeader.tsx` to Effect UI view
 * functions over the kit's `Dialog` and `AlertDialog`. The padding is
 * Astryx's own `container()`; the dialog's and the header's styles, the
 * layer resets Astryx keeps private and the `close` glyph of
 * `Icon/defaultIcons.tsx` are copied.
 *
 * The kit gives the behavior. Astryx's `<dialog>` is the kit's popup, in the
 * top layer, over a backdrop that stands for `::backdrop`; the popup keeps
 * the native modal dialog's box, fixed to the viewport and centered by
 * `margin: auto`. The kit's focus rules stand: focus moves to the kit's
 * `initialFocus` part or the first field, not to the header's title, and
 * returns where it came from on close. `purpose` maps to the kit's pointer
 * dismissal, and a `required` dialog ignores every close the kit asks for.
 * `isInline` draws the kit's dialog in place, in Astryx's inline wrapper.
 *
 * Left out: the entrance's direction from the trigger (it rises from below,
 * Astryx's direction when nothing opened it) and the settled open of a dialog
 * present on page load; the touch entrance hold, `ModalAnnounceProvider` and
 * the focus repair Astryx runs on removal; the corner variables a full-bleed
 * child reads; the title's `tabIndex` and autofocus.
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
import type * as View from "effect/ui/View";

import { Button } from "./Button.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LayoutHeader } from "./Layout.ts";
import { Text } from "./Text.ts";

export type DialogVariant = "standard" | "fullscreen";
export type DialogPurpose = "required" | "form" | "info";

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

// Copied from Astryx 0.7.17 `Dialog/Dialog.tsx`, with the native modal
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
      default: durationVars["--duration-medium-max"],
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

// Copied from Astryx 0.7.17 `Layer/layerStructureReset.stylex.ts`.
const layerStructureReset = stylex.create({
  reset: {
    "--step-connector-gap": "initial",
    "--_astryx-text-overflow-wrap": "initial",
  },
});

const GUTTER = spacingVars["--spacing-4"];
const MAX_WIDTH = `min(100%, calc(100dvw - ${GUTTER} - ${GUTTER}))`;

const cssSize = (value: number | string) =>
  typeof value === "number" ? `${String(value)}px` : value;

export interface DialogProps<M> {
  /** Whether the dialog shows. The caller stores what `onOpenChange` sends. */
  readonly isOpen: boolean;
  /** The message a request to open or close sends, as `purpose` allows. */
  readonly onOpenChange: (isOpen: boolean) => M | undefined;
  /** The preferred width, 400 by default. Numbers are pixels. */
  readonly width?: number | string | undefined;
  /** `75dvh` by default. Numbers are pixels. */
  readonly maxHeight?: number | string | undefined;
  /** A static place on screen; centered when left out. */
  readonly position?: DialogPosition | undefined;
  /** `standard` by default; `fullscreen` fills the viewport. */
  readonly variant?: DialogVariant | undefined;
  /**
   * `info`, the default, closes on Escape and a press outside; `form` on
   * Escape only; `required` on neither.
   */
  readonly purpose?: DialogPurpose | undefined;
  /** The padding inside the dialog, on the spacing scale; the theme's when left out. */
  readonly padding?: SpacingStep | undefined;
  /** Draws the dialog in place, with no backdrop, not modal and taking no focus. */
  readonly isInline?: boolean | undefined;
  /** `alertdialog` for a confirmation; `required` dialogs are one too. */
  readonly role?: "dialog" | "alertdialog" | undefined;
  /** The kit's `initialFocus`: `false` focuses the dialog itself on open. */
  readonly initialFocus?: boolean | undefined;
  /**
   * The caller's `h.div` for the dialog's box, to set an attribute or a
   * handler on it, such as a keydown that hears keys while the box itself has
   * focus. `h.div` when left out.
   */
  readonly element?: ElementOf<M, "div"> | undefined;
  /** Tells two dialogs drawn under one parent apart. */
  readonly key?: string | undefined;
  /** StyleX styles merged after the dialog's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const DialogOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument draws the content from the kit's parts.",
  },
} satisfies OmittedProps;

/**
 * A modal dialog with Astryx's look. `view` draws its content, usually a
 * `Layout` with a `DialogHeader`, from the kit's parts.
 */
export const Dialog = <M>(
  h: Html.H<M>,
  props: DialogProps<M>,
  view: (dialog: DialogParts) => View.Content<M>,
) => {
  const variant = props.variant ?? "standard";
  const purpose = props.purpose ?? "info";
  const isInline = props.isInline === true;
  const isFullscreen = variant === "fullscreen";
  const isAlert = props.role === "alertdialog" || purpose === "required";
  const { padding } = props;
  const maxHeight = isFullscreen
    ? undefined
    : cssSize(props.maxHeight ?? "75dvh");
  const sizing = isFullscreen
    ? {}
    : {
        width: cssSize(props.width ?? 400),
        "max-width": MAX_WIDTH,
        "max-height": maxHeight,
      };
  const position =
    props.position === undefined || isFullscreen
      ? {}
      : {
          margin: "0",
          top: cssSize(props.position.top ?? "auto"),
          bottom: cssSize(props.position.bottom ?? "auto"),
          "inset-inline-start": cssSize(props.position.start ?? "auto"),
          "inset-inline-end": cssSize(props.position.end ?? "auto"),
        };
  const token = spacingStepToToken[padding ?? 4] as SpacingToken;
  const ownPadding = padding !== undefined && padding !== 4;
  const containerMaxHeight = maxHeight === undefined ? {} : { maxHeight };
  const draw = (dialog: DialogParts) => {
    const inner = withStyleX(elementOf(h, "div"), [
      styles.inner,
      ...container(
        padding === undefined
          ? { useThemeDefault: "dialog", ...containerMaxHeight }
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
      isFullscreen && padding === undefined && styles.fullscreenSafeArea,
    ]).children(view(dialog));
    const popup = dialog
      .popup(
        withStyleX(
          withThemeProps(props.element ?? elementOf(h, "div"), "dialog", {
            variant,
          }),
          isInline
            ? [
                layerTextReset.reset,
                layerStructureReset.reset,
                styles.inlineWrapper,
                overlayPaddingReset.reset,
                isFullscreen && styles.fullscreen,
                props.xstyle,
              ]
            : [
                focusOutlineStyles.focusVisible,
                layerTextReset.reset,
                layerStructureReset.reset,
                styles.modal,
                styles.dialog,
                overlayPaddingReset.reset,
                isFullscreen && styles.fullscreen,
                isFullscreen && styles.fullscreenOpen,
                props.xstyle,
              ],
          { ...sizing, ...position },
        ),
      )
      .children(inner);
    return h.div(
      dialog
        .portal(h.div)
        ?.children(
          !isInline &&
            dialog.backdrop(withStyleX(elementOf(h, "div"), styles.backdrop)),
          popup,
        ),
    );
  };
  const options = {
    key: props.key,
    props: {
      open: props.isOpen,
      initialFocus: isInline ? false : props.initialFocus,
      topLayer: !isInline,
    },
    onEmit: {
      RequestedOpen: () => props.onOpenChange(true),
      RequestedClose: () =>
        purpose === "required" ? undefined : props.onOpenChange(false),
      Settled: () => undefined,
    },
    view: draw,
  };
  return isAlert
    ? KitAlertDialog.AlertDialog(h, options)
    : KitDialog.Dialog(h, {
        ...options,
        props: {
          ...options.props,
          disablePointerDismissal: purpose !== "info",
        },
      });
};

const TITLE_OFFSET = "--_dialog-header-title-offset";
const END_OFFSET = "--_dialog-header-end-offset";
const ROW_OFFSET = `min(var(${TITLE_OFFSET}), var(${END_OFFSET}), 0px)`;

// Copied from Astryx 0.7.17 `Dialog/DialogHeader.tsx`.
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

// Copied from Astryx 0.7.17 `Icon/Icon.tsx`: a registry icon's box at `sm`,
// the size a `md` Button gives its icon.
const iconStyles = stylex.create({
  span: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    color: "inherit",
    width: "var(--_icon-width, 1rem)",
    height: "var(--_icon-height, 1rem)",
    fontSize: "min(var(--_icon-width, 1rem), var(--_icon-height, 1rem))",
  },
});

/** Astryx's `close` glyph, from `Icon/defaultIcons.tsx`. */
const closeIcon = <M>(h: Html.H<M>) =>
  withStyleX(
    withThemeProps(elementOf(h, "span"), "icon", {
      size: "sm",
      color: "inherit",
    }),
    iconStyles.span,
  )
    .attr("aria-hidden", "true")
    .children(
      h.svg
        .attrs({
          xmlns: "http://www.w3.org/2000/svg",
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.5",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          width: "1em",
          height: "1em",
          "aria-hidden": "true",
        })
        .children(h.path.attr("d", "M6 6l12 12M6 18L18 6")),
    );

export interface DialogHeaderProps<M> {
  /** The title, which names the dialog. */
  readonly title: View.Content<M> | string;
  /** Drawn under the title in smaller secondary text; describes the dialog. */
  readonly subtitle?: View.Content<M> | string | undefined;
  /** The message the close button sends; no button when left out. */
  readonly onOpenChange?: ((isOpen: boolean) => M | undefined) | undefined;
  /** Drawn before the title, such as a back button. */
  readonly startContent?: View.Content<M> | undefined;
  /** Drawn after the title, before the close button. */
  readonly endContent?: View.Content<M> | undefined;
  /** The axes the end slot's edge compensation takes; set by the close button when left out. */
  readonly endContentEdgeCompensation?: "inline" | "block" | "all" | undefined;
  /** A border under the header. */
  readonly hasDivider?: boolean | undefined;
}

export const DialogHeaderOmittedProps = {} satisfies OmittedProps;

const isDrawn = (content: unknown) =>
  content !== undefined &&
  content !== null &&
  content !== false &&
  content !== "";

/**
 * A dialog's header, in a `LayoutHeader`: the title, its subtitle, and a close
 * button. `dialog` is the kit's parts `Dialog` hands its view, so the title
 * names the dialog. Returns the header's root builder.
 */
export const DialogHeader = <M>(
  h: Html.H<M>,
  dialog: DialogParts,
  props: DialogHeaderProps<M>,
): ElementOf<M, "div"> => {
  const hasClose = props.onOpenChange !== undefined;
  const close = props.onOpenChange?.(false);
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
  const closeButton = Button(h, {
    label: "Close",
    tooltip: "Close",
    variant: "ghost" satisfies ButtonVariant,
    icon: closeIcon(h),
    isIconOnly: true,
  });
  return LayoutHeader(
    h,
    { hasDivider: props.hasDivider },
    withStyleX(withThemeProps(elementOf(h, "div"), "dialog-header", {}), [
      headerStyles.container,
      compensateBlock && hasEnd && headerStyles.endBlockEdgeCompensation,
    ]).children(
      isDrawn(props.startContent) &&
        withStyleX(
          withThemeProps(
            elementOf(h, "div"),
            "dialog-header-start-content",
            {},
          ),
          [headerStyles.actions, headerStyles.startSlot],
        ).children(props.startContent),
      withStyleX(
        withThemeProps(elementOf(h, "div"), "dialog-header-title-block", {}),
        headerStyles.titleWrapper,
      ).children(
        dialog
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
          dialog
            .description(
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
          withThemeProps(elementOf(h, "div"), "dialog-header-end-content", {}),
          [
            headerStyles.actions,
            headerStyles.endSlot,
            compensateBlock && headerStyles.endBlockEdgeCompensation,
            compensateInline && headerStyles.endInlineEdgeCompensation,
          ],
        ).children(
          props.endContent,
          hasClose &&
            (close === undefined
              ? closeButton
              : closeButton.on("click", close)),
        ),
    ),
  );
};
