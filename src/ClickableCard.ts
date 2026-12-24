// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ClickableCard`: a `Card` that is one action, with the look of
 * Astryx 0.7.23 `ClickableCard/ClickableCard.tsx`.
 *
 * The control is a link with `href`, and the kit's `Button` without it. It is
 * stretched over the card behind the content, so each click on it is the
 * browser's own. The content lets the pointer through, except for the
 * controls in it, so the card's text cannot be selected. A disabled card
 * keeps its tab stop.
 *
 * Left out: the touch press that Astryx's press controller paints; the
 * router component from `LinkProvider`; putting focus back on a link that a
 * change of `isDisabled` replaces.
 */

import { stableClassName } from "@astryxdesign/core/naming";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitButton from "effect/ui/kit/Button";
import type * as View from "effect/ui/View";

import { Card, type CardElevation, type CardVariant } from "./Card.ts";
import { FOCUS_OWNER, focusOwnerStyles } from "./focusOwner.ts";
import { elementOf, type OmittedProps, withStyleX } from "./internal.ts";

const ENABLED = ':where(:not(:disabled,[aria-disabled="true"]))';
const HOVER = ':hover:where(:not(:disabled,[aria-disabled="true"]))';
const PRESSED = ":active:has(> [data-astryx-focus-owner]:active)";
const REDUCED_COARSE =
  "@media (prefers-reduced-motion: reduce) and (pointer: coarse)";
const REDUCED_FINE =
  "@media (prefers-reduced-motion: reduce) and (not (pointer: coarse))";

// Copied from Astryx 0.7.23 `ClickableCard/ClickableCard.tsx`, without the
// press controller's `data-astryx-press` arms.
const styles = stylex.create({
  interactive: {
    position: "relative",
    isolation: "isolate",
    pointerEvents: "none",
    // `:not([stylex-hack])` always matches, as in `AspectRatio.ts`.
    ":not([stylex-hack]) :is(a, button, input, select, textarea, summary, label, [tabindex], dialog, [popover])":
      { pointerEvents: "auto" },
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    textDecoration: "none",
    color: "inherit",
  },
  overlay: {
    "--_press-overlay": {
      default: "transparent",
      [ENABLED]: {
        default: null,
        [PRESSED]: {
          default: colorVars["--color-overlay-pressed"],
          "@media (pointer: coarse)": "transparent",
        },
        "@media (hover: hover)": {
          default: null,
          [HOVER]: colorVars["--color-overlay-hover"],
          [PRESSED]: colorVars["--color-overlay-pressed"],
        },
      },
    },
    "::after": {
      content: '""',
      position: "absolute",
      inset: 0,
      pointerEvents: "none",
      transitionProperty: {
        default: "background-color",
        [REDUCED_COARSE]: "opacity",
      },
      transitionDuration: {
        default: durationVars["--duration-fast"],
        [REDUCED_FINE]: "0s",
        [REDUCED_COARSE]: `min(${durationVars["--duration-exit"]}, 200ms)`,
      },
      transitionTimingFunction: {
        default: easeVars["--ease-standard"],
        [REDUCED_COARSE]: easeVars["--ease-exit"],
      },
      backgroundColor: "var(--_press-overlay)",
    },
  },
  borderless: {
    borderWidth: 0,
  },
  bordered: {
    borderColor: colorVars["--color-border"],
    paddingInlineStart: `calc(var(--container-padding-inline-start) - ${borderVars["--border-width"]})`,
    paddingInlineEnd: `calc(var(--container-padding-inline-end) - ${borderVars["--border-width"]})`,
    paddingBlockStart: `calc(var(--container-padding-block-start) - ${borderVars["--border-width"]})`,
    paddingBlockEnd: `calc(var(--container-padding-block-end) - ${borderVars["--border-width"]})`,
    transitionProperty: {
      default: "border-color",
      [REDUCED_COARSE]: "opacity",
    },
    transitionDuration: {
      default: durationVars["--duration-fast"],
      [REDUCED_FINE]: "0s",
      [REDUCED_COARSE]: `min(${durationVars["--duration-exit"]}, 200ms)`,
    },
    transitionTimingFunction: {
      default: easeVars["--ease-standard"],
      [REDUCED_COARSE]: easeVars["--ease-exit"],
    },
  },
  borderedHoverOnPointer: {
    "@media (hover: hover)": {
      [HOVER]: {
        borderColor: colorVars["--color-border-emphasized"],
      },
    },
  },
  disabled: {
    cursor: "default",
    opacity: 0.5,
  },
  control: {
    position: "absolute",
    inset: 0,
    zIndex: -1,
    padding: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
    outline: "none",
    cursor: "inherit",
  },
});

/** The props that draw the card, with Astryx's names and values. */
export interface ClickableCardLookProps {
  /** The control's accessible name, as `aria-label`. */
  readonly label: string;
  /** Makes the control a link to this address. */
  readonly href?: string | undefined;
  /** The link's target; `_blank` opens the card's link in a new tab. */
  readonly target?: string | undefined;
  /** Fades the card and makes it inert, keeping its tab stop. */
  readonly isDisabled?: boolean | undefined;
  /** A step of the spacing scale; omitted, the theme's card padding. */
  readonly padding?: SpacingStep | undefined;
  /** `default`, the only one with a border, by default. */
  readonly variant?: CardVariant | undefined;
  /** The resting shadow, `none` by default. */
  readonly elevation?: CardElevation | undefined;
  /** Numbers are pixels; strings are used as written. */
  readonly width?: SizeValue | undefined;
  /** Numbers are pixels; strings are used as written. A fixed height scrolls. */
  readonly height?: SizeValue | undefined;
  /** Numbers are pixels; strings are used as written. */
  readonly maxWidth?: SizeValue | undefined;
  /** StyleX styles merged after the card's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface ClickableCardProps<M> extends ClickableCardLookProps {
  /** The kit `Button`'s press message, for a card without `href`. */
  readonly onPress?: M | undefined;
}

export const ClickableCardOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument draws the card's content.",
  },
  onClick: { rule: "kit-owns-it", reason: "The kit `Button`'s `onPress`." },
} satisfies OmittedProps;

/**
 * A card that is one navigation or action target. Returns the card's `div`
 * builder with its content drawn; chain attributes and handlers on it, not
 * children.
 */
export const ClickableCard = <M, R = never>(
  h: Html.H<M>,
  props: ClickableCardProps<M>,
  children?: View.Input<M, R>,
) => {
  const variant = props.variant ?? "default";
  const isDisabled = props.isDisabled === true;
  const hasBorder = variant === "default";
  const control =
    props.href === undefined
      ? KitButton.Button(h, {
          element: withStyleX(elementOf(h, "button"), styles.control)
            .attr("aria-label", props.label)
            .attr(FOCUS_OWNER, ""),
          props: isDisabled
            ? { disabled: true, focusableWhenDisabled: true }
            : undefined,
          onPress: props.onPress,
        })
      : withStyleX(elementOf(h, "a"), styles.control)
          .attr("href", isDisabled ? undefined : props.href)
          .attr("target", isDisabled ? undefined : props.target)
          .attr("role", isDisabled ? "link" : undefined)
          .attr("aria-disabled", isDisabled ? "true" : undefined)
          .attr("aria-label", props.label)
          .attr("tabindex", isDisabled ? "0" : undefined)
          .attr(FOCUS_OWNER, "");
  return Card(h, {
    width: props.width,
    height: props.height,
    maxWidth: props.maxWidth,
    padding: props.padding,
    variant,
    elevation: props.elevation,
    // Astryx's literal-valued styles fall outside `StyleXStyles`.
    xstyle: [
      focusOwnerStyles.focusWithinOwner,
      styles.interactive,
      hasBorder ? styles.bordered : styles.borderless,
      !isDisabled && styles.overlay,
      !isDisabled && hasBorder && styles.borderedHoverOnPointer,
      isDisabled && styles.disabled,
      props.xstyle,
    ] as unknown as stylex.StyleXStyles,
  })
    .class(stableClassName("clickable-card"))
    .children(control, children);
};
