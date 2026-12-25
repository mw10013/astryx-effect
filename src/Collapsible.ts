// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Collapsible`, its look ported from Astryx 0.7.35
 * `Collapsible/Collapsible.tsx` and drawn on the kit's `Collapsible`. The
 * chevrons are `Icon`'s names.
 *
 * The behavior props, `key`, `props` and `onEmit`, are the kit's, as
 * `effect/ui/kit/Collapsible` documents them: the caller owns `open` and
 * stores what `Toggled` reports, and the kit owns the trigger's ARIA and the
 * panel's mounting. The look props keep Astryx's names: `trigger` is the
 * trigger's content, `children` the panel's. A disabled trigger is natively
 * `disabled`, as the kit makes it, where Astryx keeps it focusable with
 * `aria-disabled`.
 *
 * Left out: `CollapsibleGroup` and its density and dividers; the open and
 * close animation; the panel is in the page only while open, as the kit
 * draws it, where Astryx hides it with `display: none`.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  fontWeightVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import * as KitCollapsible from "effect/ui/kit/Collapsible";
import type * as View from "effect/ui/View";

import { Icon } from "./Icon.ts";
import {
  elementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";

export type CollapsibleChevronPosition = "start" | "end";

// Copied from Astryx 0.7.35 `Collapsible/Collapsible.tsx`.
const styles = stylex.create({
  root: {
    width: "100%",
  },
  trigger: {
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-large-size"],
    lineHeight: typeScaleVars["--text-large-leading"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    color: colorVars["--color-text-primary"],
    textAlign: "start",
    paddingBlock: 0,
  },
  triggerLabel: {
    textBoxEdge: "cap alphabetic",
    textBoxTrim: "trim-both",
    flexGrow: 1,
  },
  triggerDisabled: {
    cursor: "default",
    opacity: 0.5,
  },
  chevron: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: typeScaleVars["--text-large-size"],
    height: typeScaleVars["--text-large-size"],
    fontSize: typeScaleVars["--text-large-size"],
    lineHeight: typeScaleVars["--text-large-leading"],
    transitionProperty: "transform",
    transitionDuration: {
      default: `calc(${durationVars["--duration-fast"]} * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  chevronOpen: {
    transform: "rotate(180deg)",
  },
  chevronClosed: {
    transform: "rotate(0deg)",
  },
  chevronStart: {
    marginInlineEnd: spacingVars["--spacing-2"],
  },
  chevronStartOpen: {
    transform: {
      default: "rotate(90deg)",
      ':is([dir="rtl"] *)': "scaleX(-1) rotate(90deg)",
    },
  },
  chevronStartClosed: {
    transform: {
      default: "rotate(0deg)",
      ':is([dir="rtl"] *)': "scaleX(-1) rotate(0deg)",
    },
  },
  content: {
    paddingBlockStart: spacingVars["--spacing-1"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-body-size"],
    fontWeight: typeScaleVars["--text-body-weight"],
    lineHeight: typeScaleVars["--text-body-leading"],
    color: colorVars["--color-text-primary"],
  },
});

/** The props that draw the collapsible, with Astryx's names and values. */
export interface CollapsibleLookProps<M, R = never> {
  /** The trigger's content, always shown. */
  readonly trigger: View.Input<M, R>;
  /** The panel's content, shown while open. */
  readonly children?: View.Input<M, R>;
  /** Where the chevron sits, `end` by default. */
  readonly chevronPosition?: CollapsibleChevronPosition | undefined;
  /** StyleX styles merged after the root's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit `Collapsible`'s `key`, `props` and `onEmit`. */
export type CollapsibleProps<M, R = never> = CollapsibleLookProps<M, R> &
  Pick<
    View.Child.Options<
      KitCollapsible.CollapsibleProps,
      KitCollapsible.CollapsibleEvents,
      M
    >,
    "key" | "props" | "onEmit"
  >;

export const CollapsibleOmittedProps = {
  defaultIsOpen: {
    rule: "kit-owns-it",
    reason: "The kit's collapsible is controlled: the caller's `props.open`.",
  },
  isOpen: { rule: "kit-owns-it", reason: "The kit's `props.open`." },
  isDisabled: { rule: "kit-owns-it", reason: "The kit's `props.disabled`." },
  onOpenChange: { rule: "kit-owns-it", reason: "The kit's `Toggled` event." },
  value: {
    rule: "out-of-scope",
    reason: "`CollapsibleGroup`'s coordination, which no caller draws.",
  },
  animatedLayout: {
    rule: "react-runtime",
    reason: "A handle from Astryx's `useAnimatedLayout` hook.",
  },
  ref: sharedOmissions.ref,
  className: sharedOmissions.className,
  style: sharedOmissions.style,
} satisfies OmittedProps;

/** The kit's `Collapsible` with Astryx's look: the trigger row, then the panel. */
export const Collapsible = <M, R = never>(
  h: Html.H<M>,
  props: CollapsibleProps<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const position = props.chevronPosition ?? "end";
  const isStart = position === "start";
  return KitCollapsible.Collapsible(h, {
    key: props.key,
    props: props.props,
    onEmit: props.onEmit,
    view: (collapsible) => {
      const isOpen = collapsible.open;
      const isDisabled = collapsible.disabled;
      const chevron = Icon(h, {
        icon: isStart ? "chevronRight" : "chevronDown",
        color: "secondary",
        xstyle: [
          styles.chevron,
          isStart && styles.chevronStart,
          isStart
            ? isOpen
              ? styles.chevronStartOpen
              : styles.chevronStartClosed
            : isOpen
              ? styles.chevronOpen
              : styles.chevronClosed,
        ],
        size: "sm",
      });
      return collapsible
        .root(
          withStyleX(withThemeProps(elementOf(h, "div"), "collapsible", {}), [
            styles.root,
            props.xstyle,
          ]),
        )
        .children(
          collapsible
            .trigger(
              withStyleX(
                withThemeProps(elementOf(h, "button"), "collapsible-trigger", {
                  chevronPosition: position,
                  open: isOpen ? "open" : undefined,
                  disabled: isDisabled ? "disabled" : undefined,
                }),
                [
                  focusOutlineStyles.focusVisible,
                  styles.trigger,
                  !isDisabled &&
                    interactionOverlayStyles.pressedBackgroundColor,
                  isDisabled && styles.triggerDisabled,
                ],
              ),
            )
            .children(
              isStart ? chevron : null,
              withStyleX(elementOf(h, "span"), styles.triggerLabel).children(
                props.trigger,
              ),
              isStart ? null : chevron,
            ),
          collapsible
            .panel(
              withStyleX(
                withThemeProps(elementOf(h, "div"), "collapsible-content", {
                  open: isOpen ? "open" : undefined,
                }),
                styles.content,
              ),
            )
            ?.children(h.div(props.children)) ?? null,
        );
    },
  });
};
