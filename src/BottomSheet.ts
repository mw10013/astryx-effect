// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `BottomSheet`: the kit's `Drawer`, swiped down, with the look of
 * Astryx 0.7.35 `BottomSheet/BottomSheet.tsx` and
 * `BottomSheet/BottomSheetPanel.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Drawer` documents it, with
 * `virtualKeyboard` on unless the caller turns it off. A mouse drags the grab
 * bar; a finger also drags the content once it is scrolled to its top.
 *
 * With the kit's `snapPoints` the sheet's own height is the stop `1`, which
 * the caller lists. The sheet keeps its height at a lower stop and slides
 * below the screen, and its content scrolls as far as the part out of sight.
 *
 * While its content overflows, the body is a tab stop named by the sheet's
 * label, so the keys scroll a sheet with nothing else to focus.
 *
 * A sheet drawn in another sheet's content stacks on it: the sheet beneath
 * shrinks and lifts, and only its scrim draws.
 *
 * Left out: the handoff between two sheets when one closes as the other
 * opens; stacking of sheets drawn side by side; the thinner scrim at a stop of
 * a quarter of the sheet or less; the settled open of a sheet present on page
 * load.
 */

import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { container } from "@astryxdesign/core/Layout/container.stylex";
import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  focusVars,
  radiusVars,
  shadowVars,
  sizeVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import type * as Types from "effect/Types";
import type * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as KitDrawer from "effect/ui/kit/Drawer";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import * as View from "effect/ui/View";

import { layerStructureReset, overlayContainer } from "./Dialog.ts";
import {
  cssSize,
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";

export type BottomSheetHeight = "hug" | "capped" | "tall";

/** The kit drawer's parts, which a sheet's content draws with. */
export type BottomSheetParts = Component.Headless.Parts<
  typeof KitDrawer.Drawer
>;

const HEIGHT_BUDGETS: Readonly<Record<string, string>> = {
  capped: "62svh",
  tall: "92svh",
};

const SURFACE_BELOW_SCREEN = 48;
const HANDLE_BAR_HEIGHT = spacingVars["--spacing-6"];
const REDUCED_MOTION = "@media (prefers-reduced-motion: reduce)";
const HIDDEN = ":is([data-starting-style], [data-ending-style])";
const ENDING = ":is([data-ending-style])";
const COVERS = "min(var(--nested-drawers, 0), 2)";
const REST = `translateY(calc(var(--drawer-snap-point-offset, 0px) + var(--drawer-swipe-movement-y, 0px) - ${spacingVars["--spacing-2"]} * ${COVERS})) scale(calc(1 - 0.04 * ${COVERS}))`;
const DURATION = `${durationVars["--duration-medium"]} * ${reducedMotionTransform.factor}`;

// Copied from Astryx 0.7.35 `BottomSheet/BottomSheet.tsx`,
// `BottomSheet/BottomSheetPanel.tsx` and `BottomSheet/BottomSheetEdgeTint.tsx`,
// with the kit's viewport, popup and backdrop for the native `<dialog>`, its
// panel and `::backdrop`. The kit measures the popup's box to place a stop, so
// the reserve below the screen is a pseudo-element outside that box.
const styles = stylex.create({
  viewport: {
    position: "fixed",
    inset: 0,
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-end",
  },
  viewportNonModal: {
    pointerEvents: "none",
  },
  scrim: {
    position: "fixed",
    inset: 0,
    backgroundColor: colorVars["--color-overlay"],
    opacity: {
      default: "calc(1 - var(--drawer-swipe-progress, 0))",
      [HIDDEN]: 0,
    },
    transitionProperty: "opacity",
    transitionDuration: {
      default: durationVars["--duration-medium"],
      [REDUCED_MOTION]: "0.01s",
    },
    transitionTimingFunction: {
      default: easeVars["--ease-standard"],
      [ENDING]: "linear",
    },
  },
  // The kit's progress reaches 1 at the stop below the tallest.
  scrimSnapping: {
    opacity: {
      default: 1,
      [HIDDEN]: 0,
    },
  },
  sheet: {
    pointerEvents: "auto",
    boxSizing: "border-box",
    position: "relative",
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
    width: "100%",
    maxWidth: 640,
    backgroundColor: colorVars["--color-background-surface"],
    color: colorVars["--color-text-primary"],
    borderBlockStartWidth: borderVars["--border-width"],
    borderBlockStartStyle: "solid",
    borderBlockStartColor: colorVars["--color-border"],
    borderInlineStartWidth: borderVars["--border-width"],
    borderInlineStartStyle: "solid",
    borderInlineStartColor: colorVars["--color-border"],
    borderInlineEndWidth: borderVars["--border-width"],
    borderInlineEndStyle: "solid",
    borderInlineEndColor: colorVars["--color-border"],
    borderStartStartRadius: radiusVars["--radius-container"],
    borderStartEndRadius: radiusVars["--radius-container"],
    boxShadow: shadowVars["--shadow-high"],
    outline: "none",
    paddingBlockEnd: "env(safe-area-inset-bottom, 0px)",
    transformOrigin: "50% 0",
    transform: {
      default: REST,
      [HIDDEN]: {
        default: `translateY(calc(100% + ${String(SURFACE_BELOW_SCREEN)}px))`,
        [REDUCED_MOTION]: REST,
      },
    },
    opacity: {
      default: 1,
      [HIDDEN]: {
        default: 1,
        [REDUCED_MOTION]: 0,
      },
    },
    transitionProperty: "transform, opacity",
    transitionDuration: {
      default: `calc(${DURATION})`,
      [ENDING]: `calc(${DURATION} * var(--drawer-swipe-strength, 1))`,
      [REDUCED_MOTION]: "0.01s, 200ms",
    },
    transitionTimingFunction: {
      default: easeVars["--ease-standard"],
      [ENDING]: {
        default: easeVars["--ease-exit"],
        "@media (pointer: coarse)": "cubic-bezier(0.3, 0, 0.6, 0.6)",
      },
    },
    willChange: "transform, opacity",
    "::after": {
      content: '""',
      position: "absolute",
      // Under the body by 1px, so a fractional height shows no seam.
      zIndex: -1,
      insetBlockStart: "calc(100% - 1px)",
      insetInline: `calc(-1 * ${borderVars["--border-width"]})`,
      height: SURFACE_BELOW_SCREEN,
      boxSizing: "border-box",
      backgroundColor: "inherit",
      borderInlineWidth: borderVars["--border-width"],
      borderInlineStyle: "solid",
      borderInlineColor: colorVars["--color-border"],
    },
  },
  budget: (height: string) => ({
    height,
  }),
  hug: {
    height: "fit-content",
    maxHeight: "92svh",
  },
  handleBar: {
    position: "absolute",
    insetBlockStart: 0,
    insetInlineStart: 0,
    insetInlineEnd: 0,
    zIndex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    height: HANDLE_BAR_HEIGHT,
    borderStartStartRadius: "inherit",
    borderStartEndRadius: "inherit",
    backgroundImage: `linear-gradient(to bottom, ${colorVars["--color-background-surface"]} 60%, transparent)`,
    // WebKit draws the bar under the body's layer while the sheet moves.
    willChange: "transform",
    touchAction: "pinch-zoom",
    cursor: "grab",
    "::before": {
      content: '""',
      width: sizeVars["--size-element-lg"],
      height: spacingVars["--spacing-1"],
      borderRadius: radiusVars["--radius-full"],
      backgroundColor: colorVars["--color-border"],
    },
  },
  body: {
    flexGrow: 1,
    minHeight: 0,
    boxSizing: "border-box",
    position: "relative",
    overflow: "auto",
    overscrollBehavior: "contain",
    touchAction: "pan-y pinch-zoom",
    borderStartStartRadius: "inherit",
    borderStartEndRadius: "inherit",
    outlineOffset: {
      default: 0,
      ":focus-visible": `calc(-1 * ${focusVars["--focus-outline-width"]})`,
    },
    backgroundColor: colorVars["--color-background-surface"],
  },
  content: {
    display: "flow-root",
    boxSizing: "border-box",
    height: "100%",
    // WebKit ignores `min-content` on a block's min-height.
    minHeight: "fit-content",
    // Firefox ignores `fit-content` too, and would leave the padding and the
    // part below the screen out of what scrolls.
    "::after": {
      content: '""',
      display: "block",
      position: "absolute",
      width: 1,
      height:
        "calc(var(--drawer-snap-point-offset, 0px) + var(--container-padding-block-end, 0px))",
      pointerEvents: "none",
    },
  },
  // Out of flow, so a hugging sheet doesn't grow by what it scrolls.
  belowScreen: {
    position: "absolute",
    width: 1,
    height: "var(--drawer-snap-point-offset, 0px)",
    pointerEvents: "none",
  },
  // A child that escapes the padding still starts below the grab bar.
  pastGrabBar: (padding: string) => ({
    "--container-padding-block-start": `max(calc(${padding} - ${HANDLE_BAR_HEIGHT}), 0px)`,
  }),
  clearsGrabBar: {
    paddingBlockStart: `calc(var(--container-padding-block-start, 0px) + ${HANDLE_BAR_HEIGHT})`,
  },
  // iOS Safari colors its toolbar from the fixed element at the screen's edge,
  // unless it is hidden, transparent or under 10px. A mask doesn't count.
  edgeTint: {
    position: "fixed",
    insetInline: 0,
    insetBlockEnd: 0,
    height: 12,
    backgroundColor: colorVars["--color-background-surface"],
    zIndex: 2,
    pointerEvents: "none",
    maskImage: "linear-gradient(transparent, transparent)",
    WebkitMaskImage: "linear-gradient(transparent, transparent)",
  },
});

const PADDING: Readonly<Record<SpacingStep, string>> = {
  0: spacingVars["--spacing-0"],
  0.5: spacingVars["--spacing-0-5"],
  1: spacingVars["--spacing-1"],
  1.5: spacingVars["--spacing-1-5"],
  2: spacingVars["--spacing-2"],
  3: spacingVars["--spacing-3"],
  4: spacingVars["--spacing-4"],
  5: spacingVars["--spacing-5"],
  6: spacingVars["--spacing-6"],
  8: spacingVars["--spacing-8"],
  10: spacingVars["--spacing-10"],
};

const SheetBodyMessage = UiSchema.TaggedEnum({
  Measured: { overflows: Schema.Boolean },
});

const overflowOf = (body: HTMLElement) =>
  Stream.callback<boolean>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const observer = new ResizeObserver(() => {
          Queue.offerUnsafe(
            queue,
            body.scrollHeight > body.clientHeight ||
              body.scrollWidth > body.clientWidth,
          );
        });
        for (const box of [body, ...body.children]) observer.observe(box);
        return observer;
      }),
      (observer) =>
        Effect.sync(() => {
          observer.disconnect();
        }),
    ),
  );

/**
 * The kit focuses the first tab stop as the sheet opens, which the body must
 * not be, so this measures once focus is inside.
 */
const TrackOverflow = Mount.makeStream(
  "BottomSheet.TrackOverflow",
  { args: { open: Schema.Boolean, takesFocus: Schema.Boolean } },
  (body: HTMLElement, _args, changes) => {
    const sheet = body.parentElement ?? body;
    return changes.pipe(
      Stream.changesWith((a, b) => a.open === b.open),
      Stream.switchMap(({ open, takesFocus }) => {
        if (!open) return Stream.succeed(false);
        return takesFocus && !sheet.matches(":focus-within")
          ? Stream.fromEventListener(sheet, "focusin").pipe(
              Stream.take(1),
              Stream.flatMap(() => overflowOf(body)),
            )
          : overflowOf(body);
      }),
      Stream.map((overflows) => SheetBodyMessage.Measured({ overflows })),
    );
  },
);

const SheetBody = Html.component({
  name: "BottomSheetBody",
  props: Schema.Struct({
    label: Schema.String,
    open: Schema.Boolean,
    takesFocus: Schema.Boolean,
  }),
  model: Schema.Struct({ overflows: Schema.Boolean }),
  message: SheetBodyMessage,
  restore: false,
}).make({
  init: () => ({ overflows: false }),
  update: { Measured: ($, { overflows }) => $.evolve({ overflows }) },
  parts: (p, { overflows }) => ({
    body: p.part("div", (b) =>
      b
        .attrs({
          tabindex: overflows ? "0" : undefined,
          role: overflows ? "group" : undefined,
          "aria-label": overflows ? p.props.label : undefined,
        })
        .onMount(
          TrackOverflow({
            open: p.props.open,
            takesFocus: p.props.takesFocus,
          }),
        ),
    ),
  }),
});

/** The props that draw the sheet, with Astryx's names and values. */
export interface BottomSheetLookProps {
  /** Names the sheet, which has no heading of its own. */
  readonly label: string;
  /**
   * `dialog` by default. `alertdialog` is for a sheet the user has to answer,
   * Astryx's `purpose="required"`.
   */
  readonly role?: "dialog" | "alertdialog" | undefined;
  /**
   * `capped` by default, a scrolling 62% of the screen. `hug` fits the content
   * up to 92% of the screen, and `tall` is 92%. Numbers are pixels, and any
   * other string is a CSS length.
   */
  readonly height?:
    | BottomSheetHeight
    | number
    | (string & Record<never, never>)
    | undefined;
  /**
   * The padding around the content, on the spacing scale; the theme's when
   * left out. The content always starts below the grab bar.
   */
  readonly padding?: SpacingStep | undefined;
  /** StyleX styles merged after the sheet's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit `Drawer`'s `key`, `props` and `onEmit`; the sheet swipes down. */
export type BottomSheetProps<M> = BottomSheetLookProps &
  Pick<
    View.Child.Options<KitDrawer.DrawerProps, KitDrawer.DrawerEvents, M>,
    "key" | "props" | "onEmit"
  >;

export const BottomSheetOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument draws the content from the kit's parts.",
  },
  isOpen: { rule: "kit-owns-it", reason: "The kit's `props.open`." },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedOpen` and `RequestedClose` events.",
  },
  finalFocusRef: {
    rule: "kit-owns-it",
    reason: "The kit's `finalFocus` part.",
  },
  hasScrim: {
    rule: "kit-owns-it",
    reason: "The scrim follows the kit's `props.modal`; `false` draws none.",
  },
  purpose: {
    rule: "kit-owns-it",
    reason:
      'The kit\'s `props.disablePointerDismissal`; the caller refuses a `swipe` close. For `required` it also refuses an `escape-key` and a `close-watcher` one, and passes `role: "alertdialog"`.',
  },
  snapPoints: {
    rule: "kit-owns-it",
    reason:
      "The kit's `props.snapPoints`, with the sheet's own height listed as `1`, and `snapPoint`; it takes `px` and `rem` strings, and a fraction for `%`.",
  },
  sheetId: {
    rule: "out-of-scope",
    reason: "Deprecated with `BottomSheetSwitcher`, which isn't ported.",
  },
} satisfies OmittedProps;

/**
 * The kit's `Drawer` as a sheet that rises from the bottom edge, with Astryx's
 * look. `view` draws its content from the kit's parts.
 */
export const BottomSheet = <M, R = never>(
  h: Html.H<M>,
  props: BottomSheetProps<M>,
  view: (sheet: BottomSheetParts) => View.Input<M, R>,
  trigger?: (sheet: BottomSheetParts) => View.Input<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  return KitDrawer.Drawer(h, {
    key: props.key,
    props: { virtualKeyboard: true, ...props.props, swipeDirection: "down" },
    onEmit: props.onEmit,
    view: (sheet) => bottomSheetView(h, props, sheet, view, trigger),
  });
};

export const sheetButtonTrigger = (
  trigger: BottomSheetParts["trigger"],
  isDisabled = false,
) =>
  View.wrapPart(
    trigger,
    <B extends View.PartTarget<"button">>({
      element,
      disabled,
    }: {
      readonly element: B;
      readonly disabled?: boolean | undefined;
    }): ReturnType<B["attr"]> =>
      trigger(
        disabled === true || isDisabled
          ? (element.attr("disabled", "") as B)
          : element,
      ),
  );

export const bottomSheetView = <M, R>(
  h: Html.H<M>,
  props: BottomSheetLookProps & { readonly props: KitDrawer.DrawerProps },
  sheet: BottomSheetParts,
  view: (sheet: BottomSheetParts) => View.Input<M, R>,
  trigger?: (sheet: BottomSheetParts) => View.Input<M, R>,
) => {
  const { height = "capped", label, padding, role = "dialog" } = props;
  const hasScrim = props.props.modal !== false;
  // Drawn here and not in `SheetBody`'s view, which runs after the popup
  // has read the title that names it.
  const portal = sheet.portal(h.div);
  const content = portal && view(sheet);
  return h.div(
    trigger?.(sheet),
    portal?.children(
      hasScrim &&
        sheet.backdrop(
          withStyleX(elementOf(h, "div"), [
            styles.scrim,
            props.props.snapPoints !== undefined && styles.scrimSnapping,
          ]),
        ),
      sheet
        .viewport(
          withStyleX(elementOf(h, "div"), [
            styles.viewport,
            !hasScrim && styles.viewportNonModal,
          ]),
        )
        .children(
          sheet
            .popup(
              withStyleX(
                withThemeProps(elementOf(h, "div"), "bottom-sheet", {}),
                [
                  layerTextReset.reset,
                  layerStructureReset.reset,
                  styles.sheet,
                  overlayPaddingReset.reset,
                  height === "hug"
                    ? styles.hug
                    : styles.budget(HEIGHT_BUDGETS[height] ?? cssSize(height)),
                  props.xstyle,
                ],
              ).attr("aria-label", label),
            )
            .forward((popup) => popup.attr("role", role))
            .children(
              withStyleX(
                withThemeProps(elementOf(h, "div"), "bottom-sheet-handle", {}),
                styles.handleBar,
              ).attr("aria-hidden", "true"),
              SheetBody(h, {
                props: {
                  label,
                  open: props.props.open,
                  takesFocus:
                    (props.props.modal ?? true) === true ||
                    props.props.initialFocus !== false,
                },
                view: ({ body }) =>
                  body(
                    sheet.content(
                      withStyleX(elementOf(h, "div"), [
                        focusOutlineStyles.focusVisible,
                        styles.body,
                      ]),
                    ),
                  ).children(
                    withStyleX(elementOf(h, "div"), [
                      styles.content,
                      ...(padding === undefined
                        ? container({ useThemeDefault: "bottom-sheet" })
                        : [
                            ...overlayContainer("drawer", padding),
                            styles.pastGrabBar(PADDING[padding]),
                          ]),
                      styles.clearsGrabBar,
                    ]).children(content),
                    withStyleX(elementOf(h, "div"), styles.belowScreen),
                  ),
              }),
            ),
        ),
      withStyleX(elementOf(h, "div"), styles.edgeTint).attr(
        "aria-hidden",
        "true",
      ),
    ),
  );
};
