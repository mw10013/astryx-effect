// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ToggleButton`, ported from Astryx 0.7.19
 * `ToggleButton/ToggleButton.tsx` to an Effect UI view function over the
 * kit's `Toggle`. A toggle button is Astryx's ghost `Button`, so it is this
 * folder's `Button` with the kit's toggle as its `element`; the button's
 * pressed fill follows the toggle's `aria-pressed`. The label styles are
 * copied from that file, which keeps them private. `ToggleButtonGroup` draws
 * its items with `toggleButtonOn`.
 *
 * The behavior props, `props` and `onToggle`, are the kit's, as
 * `effect/ui/kit/Toggle` documents them; `element` and `tooltip` are
 * `Button`'s. The look props keep Astryx's names. A loading toggle sends no
 * `onToggle`.
 *
 * Left out: the touch press, and its wider touch target; the tooltip an
 * icon-only button draws from its label.
 */

import type { ButtonSize } from "@astryxdesign/core/Button";
import { fontWeightVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as Toggle from "effect/ui/kit/Toggle";
import type * as View from "effect/ui/View";

import { type ButtonElevation, buttonWithContent } from "./Button.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import type { TooltipTrigger } from "./Tooltip.ts";

// Copied from Astryx 0.7.19 `ToggleButton/ToggleButton.tsx`. The width
// reservation keeps a button as wide as its semibold pressed label.
const labelStyles = stylex.create({
  wrapper: {
    display: "inline-flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    maxWidth: "100%",
  },
  visible: {
    maxWidth: "100%",
    overflow: "clip",
    overflowClipMargin: 2,
    textOverflow: "ellipsis",
  },
  pressed: {
    fontWeight: fontWeightVars["--font-weight-semibold"],
  },
  widthReservation: {
    maxWidth: "100%",
    display: "block",
    fontWeight: fontWeightVars["--font-weight-semibold"],
    height: 0,
    overflow: "hidden",
    visibility: "hidden",
    pointerEvents: "none",
  },
});

/** The props that draw a toggle button, with Astryx's names and values. */
export interface ToggleButtonLookProps<M> {
  /** The visible text, or the `aria-label` when `isIconOnly`. */
  readonly label: string;
  /** `md` by default. */
  readonly size?: ButtonSize | undefined;
  /** The resting shadow, `none` by default. */
  readonly elevation?: ButtonElevation | undefined;
  /** A spinner over the hidden content, and `aria-busy`; a click sends nothing. */
  readonly isLoading?: boolean | undefined;
  /** Drawn before the label. */
  readonly icon?: View.Content<M> | string | undefined;
  /** Drawn in place of `icon` while pressed. */
  readonly pressedIcon?: View.Content<M> | string | undefined;
  /** A square button that draws only `icon`, named by `label`. */
  readonly isIconOnly?: boolean | undefined;
  /** StyleX styles merged after the button's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit's `Toggle` options, and `Button`'s `tooltip`. */
export interface ToggleButtonBehaviorProps<M> {
  /** `Toggle`'s `pressed` and `disabled`. */
  readonly props: Toggle.ToggleProps;
  /** `Toggle`'s `onToggle`: the message a click sends, from the value asked for. */
  readonly onToggle?:
    | ((event: { readonly pressed: boolean }) => M | undefined)
    | undefined;
  /** The caller's `h.button`, to stack a kit part on it. `h.button` when left out. */
  readonly element?: Toggle.ToggleElement<M> | undefined;
  /** The `trigger` part of the `Tooltip` that describes the button. */
  readonly tooltip?: TooltipTrigger | undefined;
}

export type ToggleButtonProps<M> = ToggleButtonLookProps<M> &
  ToggleButtonBehaviorProps<M>;

export const ToggleButtonOmittedProps = {
  isPressed: { rule: "kit-owns-it", reason: "`Toggle`'s `props.pressed`." },
  isDisabled: { rule: "kit-owns-it", reason: "`Toggle`'s `props.disabled`." },
  onPressedChange: { rule: "kit-owns-it", reason: "`Toggle`'s `onToggle`." },
  pressedChangeAction: {
    rule: "react-runtime",
    reason:
      "An async handler run in a React transition; `onToggle` sends a message.",
  },
  value: {
    rule: "kit-owns-it",
    reason: "A `ToggleButtonGroup` item's value, which its items take.",
  },
  tooltip: {
    rule: "kit-owns-it",
    reason:
      "A `Tooltip` around the button draws it; `tooltip` takes the tooltip's `trigger` part.",
  },
  children: {
    rule: "out-of-scope",
    reason: "Custom content in place of the label; `label` and `icon` draw it.",
  },
} satisfies OmittedProps;

/**
 * Draws a toggle button on `element`, a kit part that owns its press,
 * disabled state and `aria-pressed`: Astryx's ghost `Button`, its label
 * semibold while pressed.
 */
export const toggleButtonOn = <M>(
  h: Html.H<M>,
  look: ToggleButtonLookProps<M> & {
    readonly tooltip?: TooltipTrigger | undefined;
  },
  options: {
    readonly element: ElementOf<M, "button">;
    readonly isPressed: boolean;
    readonly isGrouped: boolean;
  },
): ElementOf<M, "button"> => {
  const { isPressed } = options;
  const isIconOnly = look.isIconOnly === true;
  const elevation = look.elevation ?? "none";
  const text = (cut: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "span"), cut).children(look.label);
  return buttonWithContent(
    h,
    {
      label: look.label,
      variant: "ghost",
      size: look.size,
      elevation,
      isLoading: look.isLoading,
      icon: (isPressed ? look.pressedIcon : undefined) ?? look.icon,
      isIconOnly,
      xstyle: look.xstyle,
      tooltip: look.tooltip,
      element: withThemeProps(options.element, "toggle-button", {
        isPressed: isPressed ? "true" : "false",
        elevation,
        grouped: options.isGrouped ? "grouped" : undefined,
      }),
    },
    isIconOnly
      ? undefined
      : withStyleX(elementOf(h, "span"), labelStyles.wrapper).children(
          text([labelStyles.visible, isPressed && labelStyles.pressed]),
          text(labelStyles.widthReservation).attr("aria-hidden", "true"),
        ),
  );
};

/**
 * A button that stays pressed until clicked again, with Astryx's look. The
 * caller owns the value: it passes `props.pressed` and stores what
 * `onToggle` reports.
 */
export const ToggleButton = <M>(
  h: Html.H<M>,
  props: ToggleButtonProps<M>,
): ElementOf<M, "button"> =>
  toggleButtonOn(h, props, {
    element: Toggle.Toggle(h, {
      element: props.element,
      props: props.props,
      onToggle: props.isLoading === true ? undefined : props.onToggle,
    }),
    isPressed: props.props.pressed,
    isGrouped: false,
  });
