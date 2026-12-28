// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ResizeHandle`: the look of Astryx 0.7.35
 * `Resizable/ResizeHandle.tsx` on `Resizable.ts`, which has its behavior.
 *
 * Astryx's `useResizable` keeps the size, and its result goes to the panel and
 * the handle. Here the caller's Model keeps it, and a `ResizableRegion` goes
 * to both:
 *
 * ```ts
 * const resizable = { size: model.width, minSize: 280, maxSize: 500 };
 * // in the layout's `end`
 * ResizeHandle(h, {
 *   resizable,
 *   isReversed: true,
 *   onEmit: {
 *     Resized: ({ size }) => Message.ResizedDetails({ size }),
 *     Committed: () => undefined,
 *     Toggled: () => undefined,
 *   },
 * }),
 * LayoutPanel(h, { resizable }).children(...),
 * ```
 *
 * A second handle in the same view needs a `key`, or the view fails.
 *
 * Of `useResizable`'s other options, `defaultSize` and `defaultIsCollapsed`
 * are the Model's first values, `onSizeChange` and `onCollapseChange` the
 * `Resized` and `Toggled` events, and `containerRef` the region's `basis`. An
 * app stores what `Committed` and `Toggled` report where Astryx has
 * `autoSaveId`, and gives each region its own handle where Astryx has
 * `regions`.
 *
 * Left out: the slide of a panel as it collapses and opens, and the handle's
 * give past its limits. The size changes at once.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { Resizable, type ResizableEvents } from "./Resizable.ts";
import type { ResizableRegion } from "./resizableRegion.ts";
import { resizeHandleMarker } from "./resizeHandleMarker.stylex.ts";

const SP1 = spacingVars["--spacing-1"];
const SP4 = spacingVars["--spacing-4"];
const SP8 = spacingVars["--spacing-8"];
const RESIZING = "[data-resizing]";
const HIT_AREA = "var(--resize-handle-hit-area, 16px)";
const DISABLED = ':is(:disabled,[aria-disabled="true"])';
/** From a pill's inner edge to the far side of the line it stands beside. */
const BRIDGE = `calc(-1 * ${SP1} - 1px)`;

// Copied from Astryx 0.7.35 `Resizable/ResizeHandle.tsx`, with the handle's own
// hover, focus and `data-resizing` in place of React state.
const styles = stylex.create({
  handle: {
    position: "relative",
    zIndex: 2,
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transitionProperty: "background-color",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  divider: {
    backgroundColor: {
      default: colorVars["--color-border"],
      [RESIZING]: colorVars["--color-border-emphasized"],
    },
  },
  horizontal: {
    width: 1,
    height: "100%",
    cursor: { default: "col-resize", [DISABLED]: "default" },
  },
  vertical: {
    height: 1,
    width: "100%",
    cursor: { default: "row-resize", [DISABLED]: "default" },
  },
  noDividerHorizontal: { backgroundColor: "transparent", width: 0 },
  noDividerVertical: { backgroundColor: "transparent", height: 0 },
  overlay: {
    position: "absolute",
    zIndex: 2,
    backgroundColor: "transparent",
  },
  overlayHorizontal: {
    insetInlineEnd: 0,
    top: 0,
    bottom: 0,
    width: HIT_AREA,
  },
  overlayVertical: {
    insetBlockEnd: 0,
    insetInlineStart: 0,
    insetInlineEnd: 0,
    height: HIT_AREA,
  },
  overlayHorizontalOnShortPane: { width: `min(${HIT_AREA}, 50%)` },
  overlayVerticalOnShortPane: { height: `min(${HIT_AREA}, 50%)` },
  disabled: { cursor: "default", pointerEvents: "none" },

  hitArea: {
    position: "absolute",
    zIndex: 1,
    touchAction: "none",
    userSelect: "none",
  },
  hitAreaHorizontal: {
    width: SP4,
    top: 0,
    bottom: 0,
    // Astryx's `rtlStyles.centerInline`.
    left: "50%",
    transform: "translate(-50%, 0px)",
    cursor: "col-resize",
  },
  hitAreaVertical: {
    height: SP4,
    insetInlineStart: 0,
    insetInlineEnd: 0,
    insetBlockStart: "50%",
    transform: "translateY(-50%)",
    cursor: "row-resize",
  },
  hitAreaWithinHandleX: { width: `min(${SP4}, 100%)` },
  hitAreaWithinHandleY: { height: `min(${SP4}, 100%)` },
  hitAreaWithinPaneX: (pane: string) => ({ width: `min(${SP4}, ${pane})` }),
  hitAreaWithinPaneY: (pane: string) => ({ height: `min(${SP4}, ${pane})` }),

  pill: {
    position: "absolute",
    zIndex: 2,
    touchAction: "none",
    userSelect: "none",
    borderRadius: radiusVars["--radius-full"],
    backgroundColor: {
      default: colorVars["--color-border"],
      [stylex.when.ancestor(RESIZING, resizeHandleMarker)]:
        colorVars["--color-border-emphasized"],
    },
    transitionProperty: "opacity, background-color, transform",
    transitionDuration: {
      default: `calc(${durationVars["--duration-fast"]} * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    top: "50%",
  },
  pillHorizontal: { width: 3, height: SP8, cursor: "col-resize" },
  pillVertical: { width: SP8, height: 3, cursor: "row-resize" },
  // A hidden pill paints nothing, so it takes no pointer either.
  pillOnInteraction: {
    opacity: {
      default: 0,
      [stylex.when.ancestor(":focus", resizeHandleMarker)]: 1,
      [stylex.when.ancestor(RESIZING, resizeHandleMarker)]: 1,
      "@media (hover: hover)": {
        default: null,
        [stylex.when.ancestor(":hover", resizeHandleMarker)]: 1,
      },
    },
    pointerEvents: {
      default: "none",
      [stylex.when.ancestor(":focus", resizeHandleMarker)]: "auto",
      [stylex.when.ancestor(RESIZING, resizeHandleMarker)]: "auto",
      "@media (hover: hover)": {
        default: null,
        [stylex.when.ancestor(":hover", resizeHandleMarker)]: "auto",
      },
    },
  },
  pillCenter: { left: "50%", transform: "translate(-50%, -50%)" },
  pillBeforeX: {
    insetInlineStart: 0,
    transform: `translate(calc(-1 * (100% + ${SP1})), -50%)`,
  },
  pillAfterX: {
    insetInlineStart: 0,
    transform: `translate(calc(1 * (100% + ${SP1})), -50%)`,
  },
  pillBeforeY: {
    top: 0,
    transform: `translate(-50%, calc(-1 * (100% + ${SP1})))`,
  },
  pillAfterY: {
    top: 0,
    transform: `translate(-50%, calc(1 * (100% + ${SP1})))`,
  },
  // A pill shown on hover can sit outside the hit area. This keeps the hover
  // while the pointer crosses the gap to it.
  bridgeRight: {
    "::before": {
      content: '""',
      position: "absolute",
      insetBlock: 0,
      insetInlineStart: { default: 0, ':is([dir="rtl"] *)': BRIDGE },
      insetInlineEnd: { default: BRIDGE, ':is([dir="rtl"] *)': 0 },
    },
  },
  bridgeLeft: {
    "::before": {
      content: '""',
      position: "absolute",
      insetBlock: 0,
      insetInlineStart: { default: BRIDGE, ':is([dir="rtl"] *)': 0 },
      insetInlineEnd: { default: 0, ':is([dir="rtl"] *)': BRIDGE },
    },
  },
  bridgeDown: {
    "::before": {
      content: '""',
      position: "absolute",
      insetInline: 0,
      insetBlockStart: 0,
      insetBlockEnd: BRIDGE,
    },
  },
  bridgeUp: {
    "::before": {
      content: '""',
      position: "absolute",
      insetInline: 0,
      insetBlockStart: BRIDGE,
      insetBlockEnd: 0,
    },
  },
});

export type PillPlacement = "start" | "end" | "center" | "auto";

/** The props that draw the handle, with Astryx's names and values. */
export interface ResizeHandleLookProps<M, R = never> {
  /** The region it resizes, which also sizes the panel beside it. */
  readonly resizable: ResizableRegion;
  /** The axis it moves along, the region's by default. */
  readonly direction?: "horizontal" | "vertical" | undefined;
  /**
   * `inline`, the default, puts it between its siblings; `overlay` over the
   * end edge of a positioned parent, for one that clips.
   */
  readonly position?: "inline" | "overlay" | undefined;
  /** For a region after the handle, such as an end panel. */
  readonly isReversed?: boolean | undefined;
  readonly isDisabled?: boolean | undefined;
  /** A 1px line along the handle; an `overlay` handle draws none. */
  readonly hasDivider?: boolean | undefined;
  /** `false` shows the pill only on hover, focus and a drag. */
  readonly isAlwaysVisible?: boolean | undefined;
  /**
   * The side of the line the pill sits on; `auto`, the default, is the
   * region's side, and the other side while it is collapsed.
   */
  readonly pillPlacement?: PillPlacement | undefined;
  /** Names the separator, "Resize handle" by default. */
  readonly label?: string | undefined;
  /** Drawn in place of the pill. */
  readonly children?: View.Input<M, R>;
  /** StyleX styles merged after the handle's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The look props, with `Resizable`'s `key` and `onEmit`. */
export type ResizeHandleProps<M, R = never> = ResizeHandleLookProps<M, R> &
  Pick<View.Child.Options<never, ResizableEvents, M>, "key" | "onEmit">;

export const ResizeHandleOmittedProps = {} satisfies OmittedProps;

/** The physical side of a horizontal pill, or the block side of a vertical one. */
const sideOf = (
  placement: PillPlacement,
  isReversed: boolean,
  isCollapsed: boolean,
) => {
  if (placement !== "auto") return placement;
  return isReversed === isCollapsed ? "start" : "end";
};

/** The separator that resizes the panel beside it; see `Resizable.ts`. */
export const ResizeHandle = <M, R = never>(
  h: Html.H<M>,
  props: ResizeHandleProps<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const {
    resizable,
    direction = resizable.direction ?? "horizontal",
    isReversed = false,
    isDisabled = false,
    isAlwaysVisible = true,
  } = props;
  const isHorizontal = direction === "horizontal";
  const isOverlay = props.position === "overlay";
  const hasDivider = props.hasDivider === true && !isOverlay;
  return Resizable(h, {
    key: props.key,
    props: {
      ...resizable,
      direction,
      reversed: isReversed,
      disabled: isDisabled,
    },
    onEmit: props.onEmit,
    view: ({ handle, size, collapsed }) => {
      const side = sideOf(props.pillPlacement ?? "auto", isReversed, collapsed);
      const isBefore = side === "start";
      const pane = `${String(size)}px`;
      return withStyleX(
        withThemeProps(handle(elementOf(h, "div")), "resize-handle", {
          direction,
        }),
        [
          focusOutlineStyles.focusVisible,
          resizeHandleMarker,
          styles.handle,
          isOverlay && [
            styles.overlay,
            isHorizontal ? styles.overlayHorizontal : styles.overlayVertical,
            size > 0 &&
              (isHorizontal
                ? styles.overlayHorizontalOnShortPane
                : styles.overlayVerticalOnShortPane),
          ],
          !isOverlay && (isHorizontal ? styles.horizontal : styles.vertical),
          hasDivider && styles.divider,
          !isOverlay &&
            !hasDivider &&
            (isHorizontal
              ? styles.noDividerHorizontal
              : styles.noDividerVertical),
          isDisabled && styles.disabled,
          props.xstyle,
        ],
      )
        .attr("aria-label", props.label ?? "Resize handle")
        .children(
          withStyleX(elementOf(h, "div").key("hit-area"), [
            styles.hitArea,
            isHorizontal ? styles.hitAreaHorizontal : styles.hitAreaVertical,
            isOverlay &&
              (isHorizontal
                ? styles.hitAreaWithinHandleX
                : styles.hitAreaWithinHandleY),
            !isOverlay &&
              size > 0 &&
              (isHorizontal
                ? styles.hitAreaWithinPaneX(pane)
                : styles.hitAreaWithinPaneY(pane)),
            isDisabled && styles.disabled,
          ]),
          props.children ??
            withStyleX(
              withThemeProps(
                elementOf(h, "div").key("pill"),
                "resize-handle-pill",
                {},
              ),
              [
                styles.pill,
                isHorizontal ? styles.pillHorizontal : styles.pillVertical,
                side === "center" && styles.pillCenter,
                side !== "center" &&
                  isHorizontal &&
                  (isBefore ? styles.pillBeforeX : styles.pillAfterX),
                side !== "center" &&
                  !isHorizontal &&
                  (isBefore ? styles.pillBeforeY : styles.pillAfterY),
                !isAlwaysVisible && styles.pillOnInteraction,
                !isAlwaysVisible &&
                  side !== "center" &&
                  isHorizontal &&
                  (isBefore ? styles.bridgeRight : styles.bridgeLeft),
                !isAlwaysVisible &&
                  side !== "center" &&
                  !isHorizontal &&
                  (isBefore ? styles.bridgeDown : styles.bridgeUp),
                isDisabled && styles.disabled,
              ],
            ),
        );
    },
  });
};
