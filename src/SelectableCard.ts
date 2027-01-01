// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `SelectableCard`: a `Card` that selects, with the look of Astryx
 * 0.7.35 `SelectableCard/SelectableCard.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Checkbox` documents it. The
 * checkbox is stretched over the card behind the content, as `ClickableCard`'s
 * control is, so the card's text cannot be selected.
 *
 * Left out: the held-Space press Astryx paints on touch devices, and the editable label field.
 */

import { stableClassName } from "@astryxdesign/core/naming";
import type { SpacingStep } from "@astryxdesign/core/Stack/stack.stylex";
import {
  colorVars,
  durationVars,
  easeVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as Checkbox from "effect/ui/kit/Checkbox";
import type * as View from "effect/ui/View";

import { Card, type CardElevation, type CardVariant } from "./Card.ts";
import { CheckboxIndicator } from "./CheckboxInput.ts";
import {
  FOCUS_OWNER,
  focusOwnerStyles,
  stretchedStyles,
} from "./focusOwner.ts";
import { indicatorOf } from "./indicators.ts";
import {
  elementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
} from "./internal.ts";
import { PressFeedback } from "./pressFeedback.ts";
import { RadioIndicator } from "./RadioList.ts";

const FORCED_COLORS = "@media (forced-colors: active)";
const REDUCED = "@media (prefers-reduced-motion: reduce)";

const ring = (color: string) => `inset 0 0 0 2px ${color}`;

// Copied from Astryx 0.7.35 `SelectableCard/SelectableCard.tsx`.
const styles = stylex.create({
  withIndicator: {
    display: "flex",
    alignItems: "flex-start",
    gap: spacingVars["--spacing-2"],
  },
  indicator: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    minWidth: spacingVars["--spacing-6"],
    minHeight: spacingVars["--spacing-6"],
  },
  content: {
    flexGrow: 1,
    minWidth: 0,
  },
  interactive: {
    "--selectable-card-ring-color": colorVars["--color-accent"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    transitionProperty: {
      default: "box-shadow, border-color",
      [REDUCED]: "opacity",
    },
    transitionDuration: {
      default: durationVars["--duration-fast"],
      [REDUCED]: `min(${durationVars["--duration-exit"]}, 200ms)`,
    },
    transitionTimingFunction: {
      default: easeVars["--ease-standard"],
      [REDUCED]: easeVars["--ease-exit"],
    },
    "::after": { borderRadius: "inherit" },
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
  selectedUnknown: {
    "--_card-ring": "inset 0 0 0 2px var(--selectable-card-ring-color)",
  },
});

// Copied from Astryx 0.7.35 `SelectableCard/SelectableCard.tsx`: each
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

/** What `renderIndicator` draws from, as `RadioIndicator` takes it. */
export interface SelectableCardIndicatorProps {
  readonly state: "checked" | "unchecked";
  readonly isDisabled: boolean;
}

/** The props that draw the card, with Astryx's names and values. */
export interface SelectableCardLookProps<M> {
  /** The checkbox's accessible name, as `aria-label`. */
  readonly label: string;
  /**
   * Draws the indicator at the card's start, hidden from assistive
   * technology: the theme's checkbox by default. `() => null` draws none.
   */
  readonly renderIndicator?:
    | ((props: SelectableCardIndicatorProps) => View.Input<M>)
    | undefined;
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
export type SelectableCardProps<M> = SelectableCardLookProps<M> &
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
  labelField: {
    rule: "out-of-scope",
    reason: "The editable label needs a separate input and card focus pattern.",
  },
  value: {
    rule: "kit-owns-it",
    reason: "Set value on the item passed to SelectableCardGroup.",
  },
} satisfies OmittedProps;

export const selectableCardControl = <M>(h: Html.H<M>, label: string) =>
  withStyleX(elementOf(h, "button"), stretchedStyles.control)
    .attr("aria-label", label)
    .attr(FOCUS_OWNER, "");

export const drawSelectableCard = <M, R>(
  h: Html.H<M>,
  props: SelectableCardLookProps<M>,
  control: View.Input<M, R>,
  {
    kind,
    isSelected,
    isDisabled,
  }: {
    readonly kind: "checkbox" | "radio";
    readonly isSelected: boolean;
    readonly isDisabled: boolean;
  },
  children?: View.Input<M, R>,
) => {
  const variant = props.variant ?? "default";
  const state = isSelected ? "checked" : "unchecked";
  const indicator =
    props.renderIndicator === undefined
      ? (
          indicatorOf(h, kind) ??
          (kind === "radio" ? RadioIndicator : CheckboxIndicator)
        )(h, {
          state,
          isDisabled,
        })
      : props.renderIndicator({ state, isDisabled });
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
      stretchedStyles.card,
      styles.interactive,
      isSelected && (selectedStyles[variant] ?? styles.selectedUnknown),
      !isDisabled && stretchedStyles.overlay,
      isSelected && styles.selectedForcedColors,
      isSelected && isDisabled && styles.selectedForcedColorsLayer,
      isDisabled && styles.disabled,
      props.xstyle,
    ] as unknown as stylex.StyleXStyles,
  })
    .class(stableClassName("selectable-card"))
    .onMount(PressFeedback())
    .attrs({
      "data-selected": isSelected ? "true" : "false",
      ...(isDisabled ? { "data-disabled": "disabled" } : {}),
    })
    .children(
      control,
      isRenderable(indicator)
        ? withStyleX(elementOf(h, "div"), styles.withIndicator).children(
            withStyleX(elementOf(h, "span"), styles.indicator)
              .attr("aria-hidden", "true")
              .children(indicator),
            withStyleX(elementOf(h, "div"), styles.content).children(children),
          )
        : children,
    );
};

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
    view: (checkbox) =>
      drawSelectableCard(
        h,
        props,
        checkbox.root(selectableCardControl(h, props.label)),
        {
          kind: "checkbox",
          isSelected: checkbox.checked,
          isDisabled: checkbox.disabled,
        },
        children,
      ),
  });
