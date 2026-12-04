// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Button`, ported from Astryx 0.7.17 `Button/Button.tsx` and built
 * on the kit's `Button`, which owns the press, the disabled state and the
 * native `type`. The styles are copied from Astryx's file, which keeps them
 * private; the focus ring, the hover overlay and the icon box are Astryx's
 * exported ones. The ghost variant's pressed fill is copied from
 * `ToggleButton/ToggleButton.tsx`, Astryx's ghost Button that stays pressed.
 *
 * A disabled button, like Astryx's, stays focusable: the kit's
 * `focusableWhenDisabled` sets `aria-disabled` and cancels its clicks. So the
 * press is `onClick`; a click handler chained on the result throws at render.
 * A button that dresses a kit part, passed as `element`, stays off the kit's
 * `Button`, which would overwrite the part's own disabled state: the part
 * owns its press, and `onClick` is a plain click handler beside it.
 * `isDisabled` dims the button, and so does a kit part dressed as a Button,
 * such as a `Toolbar` item, that disables it with `:disabled` or
 * `aria-disabled="true"`. The ghost pressed fill follows the kit's
 * `data-pressed` (a `Toggle` or `ToggleGroup` item) and `data-active` (a
 * `Tabs` tab).
 *
 * A loading button is busy: disabled to the kit, so it sends no press, but
 * it keeps its look, sets `aria-busy` and draws a `Spinner` over its hidden
 * content.
 *
 * Each button keeps a polite live region, as Astryx's does, that says
 * "Loading" while it is busy.
 *
 * Left out: the localized loading text; Astryx's immediate "Loading" when a
 * button drawn idle turns busy, which here comes a frame later; `ButtonGroup`
 * and `InputGroup` styles; the touch press that Astryx's press controller
 * writes as `data-astryx-press`, with its press layer and wider touch target;
 * the tooltip for a cut-off label.
 */

import type { ButtonSize, ButtonVariant } from "@astryxdesign/core/Button";
import { iconBoxSizeStyles } from "@astryxdesign/core/Icon/IconSize.stylex";
import { EDGE_COMP_ATTR } from "@astryxdesign/core/Layout/edgeCompensation.stylex";
import {
  colorVars,
  durationVars,
  easeVars,
  focusVars,
  fontWeightVars,
  radiusVars,
  shadowVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Component from "effect/ui/Component";
import type * as Html from "effect/ui/html/Html";
import * as KitButton from "effect/ui/kit/Button";
import * as Mount from "effect/ui/Mount";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { Spinner } from "./Spinner.ts";
import { visuallyHiddenStyles } from "./visuallyHidden.ts";

export type { ButtonSize, ButtonVariant } from "@astryxdesign/core/Button";

/**
 * The button's own popup is open. A press does not scale it then, so the
 * popup anchors to the button at rest.
 */
const POPUP_OPEN =
  '[aria-expanded="true"][aria-haspopup]:not([aria-haspopup="false"])';

/** A kit part's on state: a pressed `Toggle` or a selected `Tabs` tab. */
const PRESSED = ":is([data-pressed],[data-active])";

const FORCED_COLORS = "@media (forced-colors: active)";

// Copied from Astryx 0.7.17 `Button/Button.tsx`.
const styles = stylex.create({
  base: {
    "--button-focus-offset": focusVars["--focus-outline-offset"],
    outlineOffset: {
      default: "0",
      ":focus-visible": "var(--button-focus-offset)",
    },
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-3"],
    borderWidth: 0,
    borderStyle: "none",
    borderRadius: `var(--_button-radius, ${radiusVars["--radius-element"]})`,
    fontFamily: "inherit",
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    whiteSpace: "nowrap",
    minWidth: 0,
    maxWidth: "100%",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    transitionProperty: {
      default: "background-image, background-color, color, opacity, transform",
      [POPUP_OPEN]: "background-image, background-color, color, opacity",
    },
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  pressable: {
    transform: {
      default: "scale(1)",
      [`:active:where(:not(:disabled,[aria-disabled="true"],${POPUP_OPEN}))`]: {
        default: "scale(0.98)",
        "@media (pointer: coarse)": "scale(1)",
        "@media (prefers-reduced-motion: reduce) and (pointer: coarse)":
          "scale(1)",
        "@media (prefers-reduced-motion: reduce) and (not (pointer: coarse))":
          "scale(1)",
      },
    },
  },
  disabled: {
    opacity: {
      default: null,
      ':is(:disabled,[aria-disabled="true"]:not([aria-busy="true"]))': 0.5,
    },
  },
  dimmed: {
    opacity: 0.5,
  },
  iconOnly: {
    "--button-icon-only-aspect": "1 / 1",
    aspectRatio: "var(--button-icon-only-aspect)",
    paddingInline: 0,
    paddingBlock: 0,
    flexShrink: 0,
    maxWidth: "none",
  },
  endContentWrapper: {
    display: "inline-flex",
    alignItems: "center",
    color: "inherit",
  },
  iconWrapper: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  contentWrapper: {
    display: "flex",
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: "auto",
    alignSelf: "stretch",
    flexDirection: "inherit",
    flexWrap: "inherit",
    alignItems: "inherit",
    justifyContent: "inherit",
    gap: "inherit",
    minWidth: 0,
  },
  labelText: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    minWidth: 0,
  },
});

// Copied from Astryx 0.7.17 `Button/Button.tsx`: the overlay and hidden
// content of an `isLoading` button, which shows at once.
const loadingStyles = stylex.create({
  hiddenContent: {
    color: "transparent",
  },
  spinnerOverlay: {
    position: "absolute",
    top: 0,
    insetInlineStart: 0,
    insetInlineEnd: 0,
    bottom: 0,
    display: "grid",
    placeItems: "center",
  },
});

// Copied from Astryx 0.7.17 `Button/Button.tsx`.
const sizeStyles = stylex.create({
  sm: { height: `max(${sizeVars["--size-element-sm"]}, 1lh)` },
  md: { height: `max(${sizeVars["--size-element-md"]}, 1lh)` },
  lg: { height: `max(${sizeVars["--size-element-lg"]}, 1lh)` },
});

// Copied from Astryx 0.7.17 `Button/Button.tsx`.
const iconOnlySizeStyles = stylex.create({
  sm: { height: sizeVars["--size-element-sm"] },
  md: { height: sizeVars["--size-element-md"] },
  lg: { height: sizeVars["--size-element-lg"] },
});

// Copied from Astryx 0.7.17 `Button/Button.tsx`.
const elevationStyles = stylex.create({
  none: { boxShadow: "none" },
  low: { boxShadow: shadowVars["--shadow-low"] },
  med: { boxShadow: shadowVars["--shadow-med"] },
  high: { boxShadow: shadowVars["--shadow-high"] },
});

export type ButtonElevation = keyof typeof elevationStyles;

// Copied from Astryx 0.7.17 `Button/Button.tsx`; the ghost variant's pressed
// arms from `ToggleButton/ToggleButton.tsx`.
const variants = stylex.create({
  primary: {
    backgroundColor: colorVars["--color-accent"],
    color: colorVars["--color-on-accent"],
    "--_button-fill": colorVars["--color-accent"],
    "--_button-on-fill": colorVars["--color-on-accent"],
  },
  secondary: {
    backgroundColor: colorVars["--color-neutral"],
    color: colorVars["--color-text-primary"],
  },
  ghost: {
    forcedColorAdjust: { default: null, [PRESSED]: "none" },
    backgroundColor: {
      default: "transparent",
      [PRESSED]: {
        default: colorVars["--color-overlay-pressed"],
        [FORCED_COLORS]: "Highlight",
      },
    },
    color: {
      default: colorVars["--color-text-primary"],
      [PRESSED]: {
        default: colorVars["--color-text-primary"],
        [FORCED_COLORS]: "HighlightText",
      },
    },
  },
  destructive: {
    backgroundColor: colorVars["--color-error"],
    color: colorVars["--color-on-error"],
    "--_button-fill": colorVars["--color-error"],
    "--_button-on-fill": colorVars["--color-on-error"],
    borderColor: {
      default: null,
      [FORCED_COLORS]: "CanvasText",
    },
    outlineColor: {
      default: null,
      ":focus-visible": colorVars["--color-error"],
    },
  },
});

// Copied from Astryx 0.7.17 `Button/Button.tsx`: a solid variant's edge in
// forced colors, which discard its fill.
const forcedColorsEdge = stylex.create({
  standalone: {
    borderWidth: { default: 0, [FORCED_COLORS]: "1px" },
    borderStyle: { default: "none", [FORCED_COLORS]: "solid" },
    borderColor: { default: null, [FORCED_COLORS]: "ButtonText" },
  },
});

const iconSizeByButtonSize = {
  sm: "sm",
  md: "sm",
  lg: "md",
} as const satisfies Record<ButtonSize, keyof typeof iconBoxSizeStyles>;

export interface ButtonProps<M> {
  /** The visible text, or the `aria-label` when `isIconOnly`. */
  readonly label: string;
  /** `secondary` by default. */
  readonly variant?: ButtonVariant | undefined;
  /** `md` by default. */
  readonly size?: ButtonSize | undefined;
  /** The resting shadow, `none` by default. */
  readonly elevation?: ButtonElevation | undefined;
  /** The native `type`, `button` by default. */
  readonly type?: "button" | "submit" | "reset" | undefined;
  readonly name?: string | undefined;
  readonly value?: string | number | readonly string[] | undefined;
  /** The `id` of the form the button submits. */
  readonly form?: string | undefined;
  /** Dims the button and cancels its clicks. */
  readonly isDisabled?: boolean | undefined;
  /** Busy: a spinner over the hidden content, and no `onClick`. */
  readonly isLoading?: boolean | undefined;
  /** Drawn before the label, in a box of the button's icon size. */
  readonly icon?: View.Content<M> | string | undefined;
  /** A square button that draws only `icon`, named by `label`. */
  readonly isIconOnly?: boolean | undefined;
  /** Numbers are pixels; strings are used as written. */
  readonly width?: SizeValue | undefined;
  /** Drawn after the label; left out when `isIconOnly`. */
  readonly endContent?: View.Content<M> | string | undefined;
  /** The native `title`, where Astryx draws a tooltip. */
  readonly tooltip?: string | undefined;
  /** The message a press sends, unless the button is disabled or busy. */
  readonly onClick?: M | undefined;
  /** StyleX styles merged after the button's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
  /**
   * The `<button>` a kit part made from the caller's `h.button`, such as
   * `Menu`'s `trigger` or `Toolbar`'s `button`, to dress as this button.
   */
  readonly element?: ElementOf<M, "button"> | undefined;
}

const LOADING = "Loading";

const nextFrame = Effect.callback<number>((resume) => {
  const frame = requestAnimationFrame((time) => {
    resume(Effect.succeed(time));
  });
  return Effect.sync(() => {
    cancelAnimationFrame(frame);
  });
});

/**
 * Screen readers skip a live region that arrives holding its text, so the
 * text waits a frame, as Astryx 0.7.17's `isLiveRegionReady` makes it wait.
 */
const RevealLoading = Mount.make(
  "Button.RevealLoading",
  {},
  (region: HTMLSpanElement) =>
    Effect.gen(function* () {
      const text = region.firstChild;
      if (!(text instanceof Text)) return Component.noop;
      text.data = "";
      yield* nextFrame;
      text.data = LOADING;
      return Component.noop;
    }),
);

const size = (value: SizeValue | undefined) =>
  typeof value === "number" ? `${String(value)}px` : value;

/**
 * A button with Astryx's look. Returns the `<button>`'s builder with its
 * label and icon drawn, so the caller chains attributes, not children or a
 * click. A kit part that dresses a button, such as `Menu`'s `trigger`,
 * `Dialog`'s `close` or `Toolbar`'s `button`, comes in as `element`.
 */
export const Button = <M>(
  h: Html.H<M>,
  props: ButtonProps<M>,
): ElementOf<M, "button"> => {
  const variant = props.variant ?? "secondary";
  const buttonSize = props.size ?? "md";
  const elevation = props.elevation ?? "none";
  const isIconOnly = props.isIconOnly === true;
  const isSolid = variant !== "ghost";
  const isDisabled = props.isDisabled === true;
  const isLoading = props.isLoading === true;
  const iconSize = iconSizeByButtonSize[buttonSize];
  const liveRegion = withStyleX(
    elementOf(h, "span"),
    visuallyHiddenStyles.visuallyHidden,
  )
    .attr("role", "status")
    .attr("aria-live", "polite")
    .children(isLoading && LOADING);
  const button = withStyleX(
    withThemeProps(props.element ?? elementOf(h, "button"), "button", {
      variant,
      size: buttonSize,
      elevation,
    }),
    [
      focusOutlineStyles.focusVisible,
      styles.base,
      isIconOnly ? iconOnlySizeStyles[buttonSize] : sizeStyles[buttonSize],
      isIconOnly && styles.iconOnly,
      interactionOverlayStyles.backgroundImage,
      styles.disabled,
      isDisabled && styles.dimmed,
      styles.pressable,
      elevationStyles[elevation],
      isSolid && forcedColorsEdge.standalone,
      variants[variant],
      props.xstyle,
    ],
    { width: size(props.width) },
  )
    .attr("name", isDisabled ? undefined : props.name)
    .attr("value", props.value === undefined ? undefined : String(props.value))
    .attr("form", props.form)
    .attr("title", props.tooltip)
    .attr(
      "aria-label",
      (isIconOnly && props.label !== "") || (isLoading && !isIconOnly)
        ? props.label
        : undefined,
    )
    .attr("aria-busy", isLoading ? "true" : undefined)
    .attr(EDGE_COMP_ATTR, variant === "ghost" ? "" : undefined)
    .children(
      isLoading &&
        withStyleX(elementOf(h, "span"), loadingStyles.spinnerOverlay)
          .attr("aria-hidden", "true")
          .children(Spinner(h, { size: "sm", shade: "inherit" })),
      withStyleX(elementOf(h, "span"), [
        styles.contentWrapper,
        isLoading && loadingStyles.hiddenContent,
      ])
        .attr("aria-hidden", isLoading ? "true" : undefined)
        .children(
          props.icon !== undefined &&
            withStyleX(elementOf(h, "span"), [
              styles.iconWrapper,
              iconBoxSizeStyles[iconSize],
            ]).children(props.icon),
          !isIconOnly &&
            withStyleX(elementOf(h, "span"), styles.labelText).children(
              props.label,
            ),
          !isIconOnly &&
            props.endContent !== undefined &&
            withStyleX(elementOf(h, "span"), styles.endContentWrapper).children(
              props.endContent,
            ),
        ),
      isLoading ? liveRegion.onMount(RevealLoading()) : liveRegion,
    );
  if (props.element !== undefined) {
    const typed =
      props.type === undefined ? button : button.attr("type", props.type);
    const dressed = isDisabled
      ? typed.disabled(true)
      : isLoading
        ? typed.attr("aria-disabled", "true")
        : typed;
    return props.onClick === undefined || isLoading
      ? dressed
      : dressed.on("click", props.onClick);
  }
  return KitButton.Button(h, {
    element: button,
    props: {
      disabled: isDisabled || isLoading,
      focusableWhenDisabled: true,
      type: props.type,
    },
    onPress: props.onClick,
  });
};

/** The Astryx props `Button` and `IconButton` both leave out. */
export const buttonActionOmissions = {
  clickAction: {
    rule: "react-runtime",
    reason:
      "An async handler whose promise drives the loading state; `onClick` sends a message and `isLoading` shows busy.",
  },
  isInterruptible: {
    rule: "react-runtime",
    reason: "Belongs to `clickAction`.",
  },
  href: {
    rule: "out-of-scope",
    reason: "Link mode; a link is a `TopNavItem` or the caller's `h.a`.",
  },
  as: {
    rule: "react-runtime",
    reason: "A custom element or link component; the button is a `<button>`.",
  },
  target: { rule: "out-of-scope", reason: "Belongs to `href`." },
  rel: { rule: "out-of-scope", reason: "Belongs to `href`." },
} satisfies OmittedProps;

export const ButtonOmittedProps = {
  ...buttonActionOmissions,
  children: {
    rule: "out-of-scope",
    reason:
      "Custom content in place of the label; `label`, `icon` and `endContent` draw it.",
  },
  ref: sharedOmissions.ref,
} satisfies OmittedProps;
