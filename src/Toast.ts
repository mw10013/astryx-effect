// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Toast` and `ToastViewport`, ported from Astryx 0.7.23
 * `Toast/Toast.tsx` and `Toast/ToastViewport.tsx` to Effect UI view functions
 * over the kit's `ToastProvider`. The card's, the row's and the viewport's
 * styles are copied from Astryx's files, which keep them private; the
 * `close` glyph is `Icon`'s name.
 *
 * Showing a toast. Astryx's `useToast()` returns a function that shows one.
 * The kit has no hook: its `ToastProvider` keeps the list in its own Model,
 * and any `update` below it posts to it. Render one `ToastViewport` near the
 * root, with the app's body in its `view`; then, in any component inside
 * that `view`:
 *
 *   ClickedSave: ($) =>
 *     $.send(ToastProvider, showToast({ body: "Saved", uniqueID: "save" }))
 *
 * `showToast` turns Astryx's toast options into the kit's `RequestedAdd`.
 * Astryx's returned dismiss function is
 * `$.send(ToastProvider, { _tag: "RequestedClose", id })`. Code outside the
 * component tree posts with the kit's `Toaster` service and a `ToasterRelay`
 * in the viewport's `view`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Toast` documents it: the
 * timers, which all pause while the stack is hovered or holds keyboard
 * focus, or the window is blurred; F6 into the viewport, Tab and Escape;
 * the swipe that dismisses toward the stack's edge, the mouse's included;
 * the live regions, an error toast in the assertive one. Each card is the
 * kit's `root`, focusable, so it takes Astryx's focus ring.
 *
 * Left out: the text side measured from the painted card (the card takes
 * the theme's dark side, and an info card the light one on a dark page, the
 * sides the neutral theme's fills read best on); per-toast timer pauses, and
 * the remaining time a pause keeps; the hosting into an open modal's outlet
 * (the kit's viewport stays above a `Dialog` on its own); the fallback
 * viewport `useToast` mounts without a provider; `collisionBehavior:
 * "ignore"`, `onHide` per toast (the viewport's `onEmit` hears `Dismissed`),
 * and a node as `body`, since the kit's toast holds text; `LayerProvider`'s
 * inset and the viewport's `inset`.
 */

import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { stableClassName } from "@astryxdesign/core/naming";
import {
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  shadowVars,
  spacingVars,
  typeScaleDefaults,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import type { ToastPosition, ToastType } from "@astryxdesign/core/Toast";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitToast from "effect/ui/kit/Toast";
import type * as KitToaster from "effect/ui/kit/Toaster";
import type * as View from "effect/ui/View";

import { Button } from "./Button.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";

export { ToastProvider } from "effect/ui/kit/Toast";
export { Toaster, ToasterRelay } from "effect/ui/kit/Toaster";

const TOAST_EDGE_DRIFT = spacingVars["--spacing-2"];
const TOAST_EDGE_DRIFT_NEGATIVE = `calc(-1 * ${TOAST_EDGE_DRIFT})`;

// Copied from Astryx 0.7.23 `Toast/Toast.tsx`. `swipe` hands the kit's swipe
// movement to Astryx's own variable.
const styles = stylex.create({
  root: {
    paddingBlock: spacingVars["--spacing-4"],
    paddingInline: spacingVars["--spacing-4"],
    borderRadius: radiusVars["--radius-container"],
    boxSizing: "border-box",
    width: 400,
    maxWidth: "100%",
    boxShadow: shadowVars["--shadow-med"],
    opacity: "var(--_toast-swipe-opacity, 1)",
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleDefaults["--text-body-size"],
    lineHeight: typeScaleDefaults["--text-body-leading"],
    transform:
      "translateY(var(--_toast-swipe-y, 0px)) scale(var(--_toast-swipe-scale, 1))",
    transitionProperty: "opacity, transform",
    transitionDuration: {
      default: `calc(${durationVars["--duration-fast"]} * ${reducedMotionTransform.factor} + ${reducedMotionTransform.settle})`,
      "@media (prefers-reduced-motion: reduce)": "0.01ms",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  entering: {
    "@starting-style": {
      opacity: 0,
      transform: `translateY(var(--_toast-slide-y, ${TOAST_EDGE_DRIFT}))`,
    },
  },
  variantDefault: {
    backgroundColor: colorVars["--color-background-inverted"],
  },
  variantError: {
    backgroundColor: colorVars["--color-background-error-inverted"],
  },
  inner: {
    display: "flex",
    alignItems: "flex-start",
    flexWrap: "nowrap",
    gap: spacingVars["--spacing-3"],
    width: "100%",
  },
  content: {
    flex: 1,
    minWidth: 0,
    overflowWrap: "anywhere",
    "--_astryx-text-overflow-wrap": "anywhere",
  },
  exiting: {
    opacity: 0,
    transform: `translateY(var(--_toast-swipe-exit-y, var(--_toast-swipe-y, var(--_toast-slide-y, ${TOAST_EDGE_DRIFT})))) scale(var(--_toast-swipe-scale, 1))`,
  },
  close: {
    color: "inherit",
  },
  endContent: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    blockSize: `calc(${typeScaleDefaults["--text-body-size"]} * ${typeScaleDefaults["--text-body-leading"]})`,
    marginInlineEnd: `calc(${spacingVars["--spacing-1"]} * -1)`,
  },
  swipe: {
    "--_toast-swipe-y": "var(--toast-swipe-movement-y, 0px)",
  },
});

// Copied from Astryx 0.7.23 `theme/MediaTheme.tsx`: the box that names the
// card's text side, which draws nothing.
const mediaStyles = stylex.create({
  root: {
    display: "contents",
    color: colorVars["--color-text-primary"],
  },
});

// Copied from Astryx 0.7.23 `Layer/layerStructureReset.stylex.ts`.
const layerStructureReset = stylex.create({
  reset: {
    "--step-connector-gap": "initial",
    "--_astryx-text-overflow-wrap": "initial",
  },
});

const SAFE_AREA_INLINE_START = `max(${spacingVars["--spacing-4"]}, env(safe-area-inset-left, 0px))`;
const SAFE_AREA_INLINE_END = `max(${spacingVars["--spacing-4"]}, env(safe-area-inset-right, 0px))`;
const SAFE_AREA_BLOCK_START = `max(${spacingVars["--spacing-4"]}, env(safe-area-inset-top, 0px))`;
const SAFE_AREA_BLOCK_END = `calc(${spacingVars["--spacing-4"]} + env(safe-area-inset-bottom, 0px))`;
const SAFE_AREA_BLOCK_END_IOS = `calc(${spacingVars["--spacing-4"]} + max(env(safe-area-inset-bottom, 0px), 34px))`;

// Copied from Astryx 0.7.23 `Toast/ToastViewport.tsx`. `holder` is new:
// the box that holds the app's body and the viewport, which draws nothing.
const viewportStyles = stylex.create({
  holder: {
    display: "contents",
  },
  viewport: {
    position: "fixed",
    zIndex: 500,
    display: "flex",
    boxSizing: "border-box",
    flexDirection: "column",
    paddingBlockStart: SAFE_AREA_BLOCK_START,
    paddingBlockEnd: {
      default: SAFE_AREA_BLOCK_END,
      "@supports (-webkit-touch-callout: none)": SAFE_AREA_BLOCK_END_IOS,
    },
    paddingInlineStart: {
      default: SAFE_AREA_INLINE_START,
      ':is([dir="rtl"] *)': SAFE_AREA_INLINE_END,
    },
    paddingInlineEnd: {
      default: SAFE_AREA_INLINE_END,
      ':is([dir="rtl"] *)': SAFE_AREA_INLINE_START,
    },
    pointerEvents: "none",
    inset: "unset",
    width: "auto",
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    color: "inherit",
    overflow: "visible",
  },
  viewportEmpty: {
    display: "none",
  },
  viewportInlineSpan: {
    insetInlineStart: "var(--astryx-layer-inset-inline-start, 0px)",
    insetInlineEnd: "var(--astryx-layer-inset-inline-end, 0px)",
  },
  bottomEnd: {
    bottom: "var(--astryx-layer-inset-block-end, 0px)",
    alignItems: "flex-end",
  },
  bottomStart: {
    bottom: "var(--astryx-layer-inset-block-end, 0px)",
    alignItems: "flex-start",
  },
  topEnd: {
    top: "var(--astryx-layer-inset-block-start, 0px)",
    alignItems: "flex-end",
    flexDirection: "column-reverse",
  },
  topStart: {
    top: "var(--astryx-layer-inset-block-start, 0px)",
    alignItems: "flex-start",
    flexDirection: "column-reverse",
  },
  toastWrapper: {
    pointerEvents: "auto",
    display: "grid",
    width: "100%",
    maxWidth: 400,
    minWidth: 0,
    gridTemplateRows: "1fr",
    transitionProperty: "grid-template-rows, padding",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0.01ms",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  toastWrapperEntering: {
    "@starting-style": {
      gridTemplateRows: "0fr",
      paddingBlockEnd: 0,
    },
  },
  toastWrapperFromBottom: {
    "--_toast-slide-y": TOAST_EDGE_DRIFT,
  },
  toastWrapperFromTop: {
    "--_toast-slide-y": TOAST_EDGE_DRIFT_NEGATIVE,
  },
  toastWrapperGap: {
    paddingBlockEnd: { default: spacingVars["--spacing-2"], ":last-child": 0 },
  },
  toastWrapperGapReversed: {
    paddingBlockEnd: { default: spacingVars["--spacing-2"], ":first-child": 0 },
  },
  toastWrapperExiting: {
    gridTemplateRows: "0fr",
    paddingBlockEnd: 0,
  },
  toastWrapperInner: {
    width: "100%",
    maxWidth: "100%",
    minWidth: 0,
    minHeight: 0,
    overflow: "hidden",
  },
  toastWrapperInnerSettled: {
    overflow: "visible",
  },
  // A toast past `maxVisible`, which Astryx leaves undrawn.
  limited: {
    display: "none",
  },
});

const DISMISS_LABEL = "Dismiss notification";

/** The props that draw one toast's card, with Astryx's names and values. */
export interface ToastProps<M> {
  /** The message. */
  readonly body: View.Input<M>;
  /** `info` by default; `error` takes the error fill. */
  readonly type?: ToastType | undefined;
  /** Drawn before the close button, such as an Undo button. */
  readonly endContent?: View.Input<M>;
  /** Plays the exit: the card fades and drifts toward its edge. */
  readonly isExiting?: boolean | undefined;
  /** The message the close button sends; it sends none when left out. */
  readonly onDismiss?: M | undefined;
}

export const ToastOmittedProps = {
  isAutoHide: {
    rule: "kit-owns-it",
    reason:
      "The kit provider's timer; `showToast`'s `isAutoHide` sets the toast's `timeout`.",
  },
  autoHideDuration: {
    rule: "kit-owns-it",
    reason:
      "The kit provider's timer; `showToast`'s `autoHideDuration` sets the toast's `timeout`.",
  },
  renderContent: {
    rule: "out-of-scope",
    reason:
      "A custom card layout is the kit's `ToastProvider` drawn with the caller's own markup.",
  },
} satisfies OmittedProps;

interface CardBuilders<M> {
  readonly root: ElementOf<M, "div">;
  readonly body: ElementOf<M, "div">;
  readonly close: ElementOf<M, "button">;
}

const drawCard = <M>(
  h: Html.H<M>,
  props: ToastProps<M>,
  builders: CardBuilders<M>,
  rootStyles: stylex.StyleXArray<unknown> = [],
) => {
  const type = props.type ?? "info";
  const isError = type === "error";
  return withStyleX(withThemeProps(builders.root, "toast", { type }), [
    styles.root,
    styles.entering,
    isError ? styles.variantError : styles.variantDefault,
    props.isExiting === true && styles.exiting,
    rootStyles,
  ]).children(
    withStyleX(elementOf(h, "div"), mediaStyles.root)
      .attr("data-astryx-media", "dark")
      .attr("data-astryx-media-dark-page", isError ? undefined : "light")
      .children(
        withStyleX(elementOf(h, "div"), styles.inner).children(
          withStyleX(builders.body, styles.content).children(props.body),
          withStyleX(elementOf(h, "div"), styles.endContent).children(
            props.endContent,
            Button(h, {
              label: DISMISS_LABEL,
              variant: "ghost",
              size: "sm",
              icon: Icon(h, { icon: "close", size: "sm" }),
              isIconOnly: true,
              xstyle: styles.close,
              element: builders.close
                .key("toast-close")
                .class(stableClassName("toast-close")),
            }),
          ),
        ),
      ),
  );
};

/**
 * One toast's card, drawn in place, as Astryx's `Toast` is for previews and
 * docs. It has no timer and announces nothing; a `ToastViewport` draws the
 * toasts the app shows.
 */
export const Toast = <M>(h: Html.H<M>, props: ToastProps<M>) => {
  const close = elementOf(h, "button").attr("type", "button");
  return drawCard(h, props, {
    root: elementOf(h, "div"),
    body: elementOf(h, "div"),
    close:
      props.onDismiss === undefined
        ? close
        : close.on("click", props.onDismiss),
  });
};

/** Astryx's toast options, as `showToast` takes them. */
export interface ToastOptions {
  /** The message. */
  readonly body: string;
  /** `info` by default. */
  readonly type?: ToastType | undefined;
  /** Whether it closes on its own: `true` for `info`, `false` for `error`. */
  readonly isAutoHide?: boolean | undefined;
  /** Milliseconds before it closes on its own, 5000 by default. */
  readonly autoHideDuration?: number | undefined;
  /**
   * Names the toast, so a later `RequestedClose` or another `showToast` with
   * it reaches the same one; a second `showToast` replaces the first, as
   * Astryx's `collisionBehavior: "overwrite"`. Required, where Astryx makes
   * one up: `update` stays pure.
   */
  readonly uniqueID: string;
}

/**
 * The kit's `RequestedAdd` for Astryx's toast options. Send it to the
 * `ToastProvider` that a `ToastViewport` above renders:
 * `$.send(ToastProvider, showToast({ body: "Saved", uniqueID: "save" }))`.
 */
export const showToast = (options: ToastOptions): KitToaster.ToastRequest => {
  const type = options.type ?? "info";
  const isAutoHide = options.isAutoHide ?? type !== "error";
  return {
    _tag: "RequestedAdd",
    toast: {
      id: options.uniqueID,
      title: options.body,
      type,
      timeout: isAutoHide ? (options.autoHideDuration ?? 5000) : 0,
      priority: type === "error" ? "high" : "low",
    },
  };
};

const POSITIONS = {
  bottomEnd: viewportStyles.bottomEnd,
  bottomStart: viewportStyles.bottomStart,
  topEnd: viewportStyles.topEnd,
  topStart: viewportStyles.topStart,
} as const satisfies Record<ToastPosition, unknown>;

/** The props of the viewport that holds the app's toasts. */
export interface ToastViewportProps<M, R = never> {
  /** The corner the stack sits in, `bottomEnd` by default. */
  readonly position?: ToastPosition | undefined;
  /** How many toasts show at once, 5 by default. */
  readonly maxVisible?: number | undefined;
  /**
   * `true` by default: the viewport is a popover in the top layer. `false`
   * draws it in place, inside the caller's own top-layer element.
   */
  readonly isTopLayer?: boolean | undefined;
  /**
   * The app's body, the components that show toasts. Draw it as one
   * component, which skips the re-render when a toast changes.
   */
  readonly view: () => View.Input<M, R>;
  /**
   * Drawn before a toast's close button, such as its Undo button. `close` is
   * a `<button>` that closes the toast, the kit's `close` part, to dress with
   * `Button`'s `element` and chain a click on.
   */
  readonly endContent?:
    | ((
        toast: KitToast.ToastItem,
        close: ElementOf<M, "button">,
      ) => View.Input<M>)
    | undefined;
  /** The kit `ToastProvider`'s `Dismissed`: the user or the timer closed one. */
  readonly onEmit?:
    | View.Child.Options<
        KitToast.ToastProviderProps,
        KitToast.ToastProviderEvents,
        M
      >["onEmit"]
    | undefined;
}

/**
 * The kit's `ToastProvider` with Astryx's viewport and cards: the stack in
 * `position`'s corner, newest nearest the edge, each toast in Astryx's card.
 * Every component in `view` can send it `showToast(...)`.
 */
export const ToastViewport = <M, R = never>(
  h: Html.H<M>,
  props: ToastViewportProps<M, R>,
) => {
  const position = props.position ?? "bottomEnd";
  const isReversed = position === "topEnd" || position === "topStart";
  return KitToast.ToastProvider(h, {
    props: {
      limit: props.maxVisible ?? 5,
      topLayer: props.isTopLayer !== false,
      swipeDirections: [isReversed ? "up" : "down"],
    },
    onEmit: props.onEmit,
    view: (toastProvider) =>
      withStyleX(elementOf(h, "div"), viewportStyles.holder).children(
        props.view(),
        toastProvider
          .viewport(
            withStyleX(elementOf(h, "div"), [
              layerTextReset.reset,
              layerStructureReset.reset,
              viewportStyles.viewport,
              viewportStyles.viewportInlineSpan,
              POSITIONS[position],
              toastProvider.toasts.length === 0 && viewportStyles.viewportEmpty,
            ]),
          )
          .children(
            // The kit lists the newest first; Astryx's column ends with it.
            toastProvider.toasts.toReversed().map((toast) => {
              const isExiting = toast.transitionStatus === "ending";
              return withStyleX(h.div.key(toast.id), [
                viewportStyles.toastWrapper,
                viewportStyles.toastWrapperEntering,
                isReversed
                  ? viewportStyles.toastWrapperFromTop
                  : viewportStyles.toastWrapperFromBottom,
                isReversed
                  ? viewportStyles.toastWrapperGapReversed
                  : viewportStyles.toastWrapperGap,
                isExiting && viewportStyles.toastWrapperExiting,
                toast.limited && viewportStyles.limited,
              ]).children(
                withStyleX(elementOf(h, "div"), [
                  viewportStyles.toastWrapperInner,
                  toast.transitionStatus === undefined &&
                    viewportStyles.toastWrapperInnerSettled,
                ]).children(
                  drawCard(
                    h,
                    {
                      body: toast.title,
                      type: toast.type === "error" ? "error" : "info",
                      endContent: props.endContent?.(
                        toast,
                        toastProvider.close({
                          element: elementOf(h, "button"),
                          toast,
                        }),
                      ),
                      isExiting,
                    },
                    {
                      root: toastProvider.root({
                        element: elementOf(h, "div"),
                        toast,
                      }),
                      body: toastProvider.title({
                        element: elementOf(h, "div"),
                        toast,
                      }),
                      close: toastProvider.close({
                        element: elementOf(h, "button"),
                        toast,
                      }),
                    },
                    [focusOutlineStyles.focusVisible, styles.swipe],
                  ),
                ),
              );
            }),
          ),
      ),
  });
};
