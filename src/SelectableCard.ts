// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `SelectableCard`: a `Card` that is a `<label>` around the kit's
 * `Checkbox`, with the look of Astryx 0.7.23
 * `SelectableCard/SelectableCard.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Checkbox` documents it. The
 * browser clicks the checkbox for a click on the label, and leaves a click on
 * a button or link inside the card to that control.
 *
 * Left out: the touch press that Astryx's press controller paints; the radio
 * a `SelectableCardGroup` makes of the checkbox.
 */

import { stableClassName } from "@astryxdesign/core/naming";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import {
  colorVars,
  durationVars,
  easeVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as Checkbox from "effect/ui/kit/Checkbox";
import type * as View from "effect/ui/View";

import { Card, type CardElevation, type CardVariant } from "./Card.ts";
import { FOCUS_OWNER, focusOwnerStyles } from "./focusOwner.ts";
import { elementOf, type OmittedProps, withStyleX } from "./internal.ts";

const ENABLED = ':where(:not(:disabled,[aria-disabled="true"]))';
const HOVER = ':hover:where(:not(:disabled,[aria-disabled="true"]))';
// The browser makes a label's control `:active` along with the label, so the
// card's own checkbox is left out.
const PRESSED =
  ":active:not(:has(:is(a, button, input, select, textarea, summary, [tabindex]):not([data-astryx-focus-owner]):active))";
const FORCED_COLORS = "@media (forced-colors: active)";
const REDUCED_COARSE =
  "@media (prefers-reduced-motion: reduce) and (pointer: coarse)";
const REDUCED_FINE =
  "@media (prefers-reduced-motion: reduce) and (not (pointer: coarse))";

const ring = (color: string) => `inset 0 0 0 2px ${color}`;

// Copied from Astryx 0.7.23 `SelectableCard/SelectableCard.tsx`, without the
// press controller's `data-astryx-press` arms.
const styles = stylex.create({
  interactive: {
    "--selectable-card-ring-color": colorVars["--color-accent"],
    display: "block",
    position: "relative",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    transitionProperty: {
      default: "box-shadow, border-color",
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
      borderRadius: "inherit",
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
  selectedForcedColors: {
    "::after": {
      borderWidth: { default: null, [FORCED_COLORS]: "2px" },
      borderStyle: { default: null, [FORCED_COLORS]: "solid" },
      borderColor: { default: null, [FORCED_COLORS]: "Highlight" },
    },
  },
  selectedForcedColorsLayer: {
    "::after": {
      content: { default: null, [FORCED_COLORS]: '""' },
      position: { default: null, [FORCED_COLORS]: "absolute" },
      inset: { default: null, [FORCED_COLORS]: 0 },
      borderRadius: { default: null, [FORCED_COLORS]: "inherit" },
      pointerEvents: { default: null, [FORCED_COLORS]: "none" },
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
  selectedUnknown: {
    "--_card-ring": "inset 0 0 0 2px var(--selectable-card-ring-color)",
  },
});

// Copied from Astryx 0.7.23 `SelectableCard/SelectableCard.tsx`: each
// variant's ring, the accent on the neutral ones.
const selectedStyles: Partial<Record<CardVariant, stylex.StyleXStyles>> =
  stylex.create({
    default: {
      borderColor: colorVars["--color-accent"],
      "--_card-ring": ring(colorVars["--color-accent"]),
    },
    transparent: {
      borderColor: colorVars["--color-accent"],
      "--_card-ring": ring(colorVars["--color-accent"]),
    },
    muted: {
      borderColor: colorVars["--color-accent"],
      "--_card-ring": ring(colorVars["--color-accent"]),
    },
    blue: {
      borderColor: colorVars["--color-border-blue"],
      "--_card-ring": ring(colorVars["--color-border-blue"]),
    },
    cyan: {
      borderColor: colorVars["--color-border-cyan"],
      "--_card-ring": ring(colorVars["--color-border-cyan"]),
    },
    gray: {
      borderColor: colorVars["--color-border-gray"],
      "--_card-ring": ring(colorVars["--color-border-gray"]),
    },
    green: {
      borderColor: colorVars["--color-border-green"],
      "--_card-ring": ring(colorVars["--color-border-green"]),
    },
    orange: {
      borderColor: colorVars["--color-border-orange"],
      "--_card-ring": ring(colorVars["--color-border-orange"]),
    },
    pink: {
      borderColor: colorVars["--color-border-pink"],
      "--_card-ring": ring(colorVars["--color-border-pink"]),
    },
    purple: {
      borderColor: colorVars["--color-border-purple"],
      "--_card-ring": ring(colorVars["--color-border-purple"]),
    },
    red: {
      borderColor: colorVars["--color-border-red"],
      "--_card-ring": ring(colorVars["--color-border-red"]),
    },
    teal: {
      borderColor: colorVars["--color-border-teal"],
      "--_card-ring": ring(colorVars["--color-border-teal"]),
    },
    yellow: {
      borderColor: colorVars["--color-border-yellow"],
      "--_card-ring": ring(colorVars["--color-border-yellow"]),
    },
  });

/** The props that draw the card, with Astryx's names and values. */
export interface SelectableCardLookProps {
  /** The checkbox's accessible name, as `aria-label`. */
  readonly label: string;
  /** A step of the spacing scale; omitted, the theme's card padding. */
  readonly padding?: SpacingStep | undefined;
  /** `default`, the only one with a border, by default. */
  readonly variant?: CardVariant | undefined;
  /** The resting shadow, `none` by default; the ring draws over it. */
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

/** The kit `Checkbox`'s `key`, `props` and `onEmit`. */
export type SelectableCardProps<M> = SelectableCardLookProps &
  Pick<
    View.Child.Options<never, Checkbox.CheckboxEvents, M>,
    "key" | "onEmit"
  > & { readonly props: Checkbox.CheckboxProps };

export const SelectableCardOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument draws the card's content.",
  },
  isSelected: { rule: "kit-owns-it", reason: "The kit's `props.checked`." },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Toggled` event." },
  isDisabled: { rule: "kit-owns-it", reason: "The kit's `props.disabled`." },
  value: {
    rule: "out-of-scope",
    reason: "The card's value in a `SelectableCardGroup`, which is left out.",
  },
} satisfies OmittedProps;

/** A card that toggles between selected and not, inside the kit's `Checkbox`. */
export const SelectableCard = <M, R = never>(
  h: Html.H<M>,
  props: SelectableCardProps<M>,
  children?: View.Input<M, R>,
) =>
  Checkbox.Checkbox(h, {
    key: props.key,
    props: props.props,
    onEmit: props.onEmit,
    view: (checkbox) => {
      const variant = props.variant ?? "default";
      const isSelected = checkbox.checked;
      const isDisabled = checkbox.disabled;
      return Card({ div: h.label } as unknown as Html.H<M>, {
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
          isSelected && (selectedStyles[variant] ?? styles.selectedUnknown),
          !isDisabled && styles.overlay,
          isSelected && styles.selectedForcedColors,
          isSelected && isDisabled && styles.selectedForcedColorsLayer,
          isDisabled && styles.disabled,
          props.xstyle,
        ] as unknown as stylex.StyleXStyles,
      })
        .class(stableClassName("selectable-card"))
        .attrs({
          "data-selected": isSelected ? "true" : "false",
          ...(isDisabled ? { "data-disabled": "disabled" } : {}),
        })
        .children(
          checkbox.root(
            withStyleX(elementOf(h, "button"), styles.srOnly)
              .attr("aria-label", props.label)
              .attr(FOCUS_OWNER, ""),
          ),
          children,
        );
    },
  });
