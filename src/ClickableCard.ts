// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ClickableCard`, ported from Astryx 0.7.19
 * `ClickableCard/ClickableCard.tsx`: a `Card` whose surface is one action,
 * a visually hidden button or link inside it. The styles are copied from
 * Astryx's file, which keeps them private; the ring is `focusOwner.ts`'s,
 * drawn on the card while its hidden control has keyboard focus.
 *
 * With `href`, the control is an `<a>`. Without it, the control is the kit's
 * `Button`, and its behavior prop, `onPress`, is the kit's, as
 * `effect/ui/kit/Button` documents it. A click on the card's surface clicks
 * the control (`clickableContainer.ts`); a click on a button or link inside
 * the card stays with it. A disabled card keeps its tab stop: its link drops
 * `href` and its button is the kit's `focusableWhenDisabled`.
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
import {
  ClickableContainer,
  PRESSABLE_CONTAINER,
} from "./clickableContainer.ts";
import { FOCUS_OWNER, focusOwnerStyles } from "./focusOwner.ts";
import { elementOf, type OmittedProps, withStyleX } from "./internal.ts";

const ENABLED = ':where(:not(:disabled,[aria-disabled="true"]))';
const HOVER = ':hover:where(:not(:disabled,[aria-disabled="true"]))';
const REDUCED_COARSE =
  "@media (prefers-reduced-motion: reduce) and (pointer: coarse)";
const REDUCED_FINE =
  "@media (prefers-reduced-motion: reduce) and (not (pointer: coarse))";

// Copied from Astryx 0.7.19 `ClickableCard/ClickableCard.tsx`, without the
// press controller's `data-astryx-press` arms.
const styles = stylex.create({
  interactive: {
    position: "relative",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    textDecoration: "none",
    color: "inherit",
  },
  overlay: {
    "--_nested-press-paint": "initial",
    "--_nested-press-rest": {
      default: "transparent",
      [ENABLED]: {
        default: null,
        "@media (hover: hover)": {
          default: null,
          [HOVER]: colorVars["--color-overlay-hover"],
        },
      },
    },
    "--_press-overlay": {
      default: "transparent",
      [ENABLED]: {
        default: null,
        ":active": {
          default: `var(--_nested-press-paint, ${colorVars["--color-overlay-pressed"]})`,
          "@media (pointer: coarse)": "transparent",
        },
        "@media (hover: hover)": {
          default: null,
          [HOVER]: colorVars["--color-overlay-hover"],
          ":active": `var(--_nested-press-paint, ${colorVars["--color-overlay-pressed"]})`,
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
  srOnly: {
    position: "absolute",
    width: "1px",
    height: "1px",
    padding: 0,
    margin: "-1px",
    overflow: "hidden",
    clip: "rect(0, 0, 0, 0)",
    whiteSpace: "nowrap",
    borderWidth: 0,
  },
});

/** The props that draw the card, with Astryx's names and values. */
export interface ClickableCardLookProps {
  /** The hidden control's accessible name, as `aria-label`. */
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
          element: withStyleX(elementOf(h, "button"), styles.srOnly)
            .attr("aria-label", props.label)
            .attr(FOCUS_OWNER, ""),
          props: isDisabled
            ? { disabled: true, focusableWhenDisabled: true }
            : undefined,
          onPress: props.onPress,
        })
      : withStyleX(elementOf(h, "a"), styles.srOnly)
          .attr("href", isDisabled ? undefined : props.href)
          .attr("target", isDisabled ? undefined : props.target)
          .attr("role", isDisabled ? "link" : undefined)
          .attr("aria-disabled", isDisabled ? "true" : undefined)
          .attr("aria-label", props.label)
          .attr("tabindex", "0")
          .attr(FOCUS_OWNER, "");
  const card = Card(h, {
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
    .attr(PRESSABLE_CONTAINER, "");
  return (isDisabled ? card : card.onMount(ClickableContainer())).children(
    control,
    children,
  );
};
