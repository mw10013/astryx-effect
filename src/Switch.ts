// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Switch`: the kit's `Switch` inside its `Field`, with the look of
 * Astryx 0.7.35 `Switch/Switch.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Switch` and
 * `effect/ui/kit/Field` document it.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  focusVars,
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as Field from "effect/ui/kit/Field";
import * as KitSwitch from "effect/ui/kit/Switch";

import { Announcement } from "./Announcement.ts";
import {
  disabledHelp,
  fieldLabel,
  type FieldLabelIcon,
  type FieldLookStatusType,
  fieldStatus,
  type FormLayoutDefaults,
} from "./fieldParts.ts";
import { Icon } from "./Icon.ts";
import {
  cssSize,
  elementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { Spinner } from "./Spinner.ts";
import { switchScope } from "./switchMarkers.stylex";
import { SwitchTouch } from "./switchTouch.ts";
import type { TooltipTrigger } from "./Tooltip.ts";

export type SwitchSize = "sm" | "md";
export type SwitchLabelPosition = "start" | "end";
export type SwitchLabelSpacing = "hug" | "spread";

// Copied from Astryx 0.7.35 `Switch/Switch.tsx`.
const THUMB_SIZE = {
  sm: { off: 14, on: 16 },
  md: { off: 16, on: 20 },
} as const;

const TOUCH = "@media (pointer: coarse)";
const REDUCED = "@media (prefers-reduced-motion: reduce)";
const FORCED = "@media (forced-colors: active)";
const HOVER = "@media (hover: hover) and (forced-colors: none)";

// Copied from Astryx 0.7.35 `Switch/Switch.tsx`: the size's own thumb unless
// a theme sizes it, and its place at each end of the track.
const thumbWidth = (px: number) =>
  `var(--_switch-thumb-width, ${String(px)}px)`;
const thumbHeight = (px: number) =>
  `var(--_switch-thumb-height, ${String(px)}px)`;
const OFF_PLACE = "calc(50cqb - 50%)";
const ON_TRAVEL = "calc(100cqi - 50cqb - 50%)";
const pressedImage = `linear-gradient(${colorVars["--color-overlay-pressed"]}, ${colorVars["--color-overlay-pressed"]})`;

// Copied from Astryx 0.7.35 `Switch/Switch.tsx`, without the touch padding.
const trackSizeStyles = stylex.create({
  sm: { width: 32, height: 20, padding: 2 },
  md: { width: 40, height: 24, padding: 4 },
});

// Copied from Astryx 0.7.35 `Switch/Switch.tsx`, without the touch rest.
const thumbOffSizeStyles = stylex.create({
  sm: {
    width: thumbWidth(THUMB_SIZE.sm.off),
    height: thumbHeight(THUMB_SIZE.sm.off),
    transform: {
      default: `translateX(${OFF_PLACE})`,
      ':is([dir="rtl"] *)': `translateX(calc(-1 * ${OFF_PLACE}))`,
    },
  },
  md: {
    width: thumbWidth(THUMB_SIZE.md.off),
    height: thumbHeight(THUMB_SIZE.md.off),
    transform: {
      default: `translateX(${OFF_PLACE})`,
      ':is([dir="rtl"] *)': `translateX(calc(-1 * ${OFF_PLACE}))`,
    },
  },
});

// Copied from Astryx 0.7.35 `Switch/Switch.tsx`, without the touch rest.
const thumbOnSizeStyles = stylex.create({
  sm: {
    width: thumbWidth(THUMB_SIZE.sm.on),
    height: thumbHeight(THUMB_SIZE.sm.on),
    transform: {
      default: `translateX(${ON_TRAVEL})`,
      ':is([dir="rtl"] *)': `translateX(calc(-1 * ${ON_TRAVEL}))`,
    },
  },
  md: {
    width: thumbWidth(THUMB_SIZE.md.on),
    height: thumbHeight(THUMB_SIZE.md.on),
    transform: {
      default: `translateX(${ON_TRAVEL})`,
      ':is([dir="rtl"] *)': `translateX(calc(-1 * ${ON_TRAVEL}))`,
    },
  },
});

// Copied from Astryx 0.7.35 `Switch/Switch.tsx`.
const labelWrapperSizeStyles = stylex.create({
  sm: { minHeight: 20 },
  md: { minHeight: 24 },
});

// Copied from Astryx 0.7.35 `Switch/Switch.tsx`.
const styles = stylex.create({
  container: {
    display: "flex",
    alignItems: "center",
    gap: `var(--_switch-field-gap, ${spacingVars["--spacing-2"]})`,
  },
  containerLabelHidden: {
    gap: 0,
  },
  containerSpread: {
    justifyContent: "space-between",
    width: "100%",
  },
  statusGap: {
    marginTop: spacingVars["--spacing-2"],
  },
  switchWrapper: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    isolation: "isolate",
  },
  touchTarget: {
    "::before": {
      content: { default: null, [TOUCH]: '""' },
      position: "absolute",
      width: 44,
      height: 44,
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
      pointerEvents: "var(--switch-target-events, auto)",
    },
  },
  track: {
    position: "relative",
    "::after": {
      content: {
        default: null,
        "@media (pointer: coarse) and (forced-colors: none)": '""',
      },
      position: "absolute",
      inset: 0,
      borderRadius: "inherit",
      backgroundColor: colorVars["--color-accent"],
      backgroundImage: {
        default: null,
        [stylex.when.ancestor(":active", switchScope)]: pressedImage,
      },
      transitionProperty: "opacity",
      transitionDuration: {
        default: durationVars["--duration-fast"],
        [REDUCED]: "0s",
      },
      pointerEvents: "none",
    },
    display: "flex",
    alignItems: "center",
    containerType: "size",
    borderRadius: radiusVars["--radius-full"],
    transitionProperty: "background-color",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      [REDUCED]: "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    boxSizing: "border-box",
    borderWidth: { default: 0, [FORCED]: "1px" },
    borderStyle: { default: "none", [FORCED]: "solid" },
    borderColor: { default: null, [FORCED]: "CanvasText" },
    backgroundImage: {
      default: null,
      [stylex.when.ancestor(":active", switchScope)]: {
        default: null,
        "@media (forced-colors: none)": pressedImage,
      },
    },
    // Not Astryx's: the track is the kit's button, where Astryx's is a div
    // under an invisible checkbox whose cursor it shows.
    margin: 0,
    appearance: "none",
    cursor: { default: "pointer", ":disabled": "default" },
    // Astryx draws this ring on the track when the checkbox before it has
    // focus; here the track is the focused button.
    outline: {
      default: "none",
      ":focus-visible": `${focusVars["--focus-outline-width"]} ${focusVars["--focus-outline-style"]} ${focusVars["--focus-outline-color"]}`,
    },
    outlineOffset: {
      default: null,
      ":focus-visible": focusVars["--focus-outline-offset"],
    },
  },
  trackOff: {
    "::after": { opacity: "var(--switch-fade, 0)" },
    backgroundColor: {
      default: colorVars["--color-background-gray"],
      [FORCED]: "Canvas",
      [stylex.when.ancestor(":hover", switchScope)]: {
        [HOVER]: `color-mix(in srgb, ${colorVars["--color-background-gray"]}, ${colorVars["--color-tint-hover"]} 5%)`,
      },
    },
  },
  trackOn: {
    "::after": { opacity: "var(--switch-fade, 1)" },
    backgroundColor: {
      default: colorVars["--color-accent"],
      [TOUCH]: colorVars["--color-background-gray"],
      [FORCED]: "Highlight",
      [stylex.when.ancestor(":hover", switchScope)]: {
        [HOVER]: `color-mix(in srgb, ${colorVars["--color-accent"]}, ${colorVars["--color-tint-hover"]} 15%)`,
      },
    },
  },
  trackDisabled: {
    opacity: 0.5,
    borderColor: { default: null, [FORCED]: "GrayText" },
  },
  trackDisabledOff: {
    backgroundColor: colorVars["--color-background-gray"],
  },
  thumb: {
    zIndex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "50%",
    transitionProperty:
      "transform, translate, width, height, scale, box-shadow",
    transitionDuration: {
      default: `calc(${durationVars["--duration-fast"]} * ${reducedMotionTransform.factor})`,
      [REDUCED]: "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    backgroundImage: {
      default: null,
      [stylex.when.ancestor(":active", switchScope)]: {
        default: null,
        "@media (forced-colors: none)": pressedImage,
      },
    },
  },
  thumbOff: {
    backgroundColor: {
      default: colorVars["--color-background-surface"],
      [FORCED]: "CanvasText",
    },
  },
  thumbOn: {
    backgroundColor: {
      default: colorVars["--color-background-surface"],
      [FORCED]: "HighlightText",
    },
  },
  labelWrapper: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
  },
});

/** The props that draw the switch, with Astryx's names and values. */
export interface SwitchLookProps {
  readonly labelTooltip?: string | undefined;
  readonly disabledMessage?: string | undefined;
  readonly labelIcon?: FieldLabelIcon | undefined;

  /** Names the switch; always drawn, visually hidden when `isLabelHidden`. */
  readonly label: string;
  readonly isLabelHidden?: boolean | undefined;
  /** Drawn below the label, and describes the switch. */
  readonly description?: string | undefined;
  /** Shows "Optional" after the label; wins over `isRequired`. */
  readonly isOptional?: boolean | undefined;
  /** Shows "Required" after the label; the kit's `required`. */
  readonly isRequired?: boolean | undefined;
  /**
   * The `FormLayout` the switch sits in, which its fields callback hands
   * over. Its `defaultOptionality` decides which marker the label shows, but
   * never makes the switch required: unchecked is an answer.
   */
  readonly formLayout?: FormLayoutDefaults | undefined;
  /** A spinner in the thumb and `aria-busy`; the switch still toggles. */
  readonly isLoading?: boolean | undefined;
  /** `md` by default: a 40 × 24 track, or 32 × 20 for `sm`. */
  readonly size?: SwitchSize | undefined;
  /** Which side of the switch the label is on, `end` by default. */
  readonly labelPosition?: SwitchLabelPosition | undefined;
  /** `hug`, the default, keeps them together; `spread` pushes them apart. */
  readonly labelSpacing?: SwitchLabelSpacing | undefined;
  /** A warning's or a success's message, drawn below the switch. */
  readonly status?:
    | {
        readonly type: FieldLookStatusType;
        readonly message?: string | undefined;
      }
    | undefined;
  /** The whole field's width. Numbers are pixels; strings are used as written. */
  readonly width?: SizeValue | undefined;
  /** StyleX styles merged after the field's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit's `Switch` and `Field` options, and the text of `Field`'s error. */
export interface SwitchBehaviorProps<M> {
  /** The kit `Field`'s `key`, for a view that draws several switches. */
  readonly key?: string | undefined;
  /**
   * `Switch`'s `checked`, `disabled`, `readOnly` and form field, and
   * `Field`'s `invalid`. `isRequired` is the kit's `required`.
   */
  readonly props: Omit<KitSwitch.SwitchProps, "required"> &
    Pick<Field.FieldProps, "invalid">;
  /** `Switch`'s `onToggle`: the message a click sends, from the value asked for. */
  readonly onToggle?:
    | ((event: { readonly checked: boolean }) => M | undefined)
    | undefined;
  /** The `trigger` part of the `Tooltip` that describes the switch. */
  readonly tooltip?: TooltipTrigger | undefined;
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
}

export type SwitchProps<M> = SwitchLookProps & SwitchBehaviorProps<M>;

export const SwitchOmittedProps = {
  ref: sharedOmissions.ref,
  value: { rule: "kit-owns-it", reason: "`Switch`'s `props.checked`." },
  onChange: { rule: "kit-owns-it", reason: "`Switch`'s `onToggle`." },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "`Switch`'s and `Field`'s `props.disabled`.",
  },
  htmlName: { rule: "kit-owns-it", reason: "`Switch`'s `props.name`." },
  changeAction: {
    rule: "react-runtime",
    reason:
      "An async handler whose promise drives the pending state; `onToggle` sends a message.",
  },
  onFocus: {
    rule: "kit-owns-it",
    reason: "The kit's `Field` handles the switch's focus.",
  },
  onBlur: {
    rule: "kit-owns-it",
    reason: "The kit's `Field` handles the switch's blur.",
  },
} satisfies OmittedProps;

/**
 * A labelled on/off switch with Astryx's look. Draws the track and thumb,
 * the label beside them with the description below it, and the message box
 * below the row; the kit's `Field` keeps whether the switch has focus, so a
 * view that draws several gives each its own `key`.
 */
export const Switch = <M>(h: Html.H<M>, props: SwitchProps<M>) => {
  const size = props.size ?? "md";
  const labelPosition = props.labelPosition ?? "end";
  const labelSpacing = props.labelSpacing ?? "hug";
  const isLabelHidden = props.isLabelHidden === true;
  const isLoading = props.isLoading === true;
  const isRequired = props.isRequired === true && props.isOptional !== true;
  const isOn = props.props.checked;
  const statusId = h.id("switch-status", props.key ?? props.label);
  return Field.Field(h, {
    key: props.key,
    props: {
      disabled: props.props.disabled,
      invalid: props.props.invalid,
      described: props.description !== undefined,
    },
    view: (field) => {
      const isDisabled = field.disabled;
      const isInteractive =
        !isDisabled &&
        props.props.readOnly !== true &&
        props.onToggle !== undefined;
      const help = disabledHelp(
        h,
        "switch",
        props.key ?? props.label,
        isDisabled ? props.disabledMessage : undefined,
      );
      const { describedBy, box } = fieldStatus(h, field, {
        id: statusId,
        error: props.error,
        status: props.status,
        variant: "detached",
        xstyle: styles.statusGap,
      });
      const track = KitSwitch.Switch(h, {
        props: {
          ...props.props,
          disabled: isDisabled,
          required: isRequired,
        },
        onToggle: props.onToggle,
        view: (parts) =>
          withStyleX(
            withThemeProps(
              parts.root(field.control(props.tooltip?.(h.button) ?? h.button)),
              "switch",
              {
                size,
              },
            ),
            [
              styles.track,
              isInteractive && styles.touchTarget,
              trackSizeStyles[size],
              isOn ? styles.trackOn : styles.trackOff,
              isDisabled && styles.trackDisabled,
              isDisabled && !isOn && styles.trackDisabledOff,
            ],
          )
            .attr("aria-busy", isLoading ? "true" : undefined)
            .attr("data-swipe-ignore", isInteractive ? "x" : undefined)
            .attr(
              "aria-describedby",
              [describedBy, help.descriptionId].filter(Boolean).join(" ") ||
                undefined,
            )
            .children(
              withStyleX(
                withThemeProps(parts.thumb(h.span), "switch-thumb", { size }),
                [
                  styles.thumb,
                  isOn ? thumbOnSizeStyles[size] : thumbOffSizeStyles[size],
                  isOn ? styles.thumbOn : styles.thumbOff,
                ],
              )
                .onMount(
                  SwitchTouch({
                    checked: isOn,
                    interactive: isInteractive,
                  }),
                )
                .children(
                  isLoading &&
                    Spinner(h, { size: "sm" }).attr("aria-hidden", "true"),
                ),
            ),
      });
      const control = withStyleX(
        elementOf(h, "div"),
        styles.switchWrapper,
      ).children(track);
      const labelElement = withStyleX(elementOf(h, "div"), [
        styles.labelWrapper,
        labelWrapperSizeStyles[size],
      ]).children(
        fieldLabel(h, field, {
          element: withThemeProps(field.label(h.label), "switch-label", {}),
          look: props,
          icon:
            props.labelIcon !== undefined &&
            Icon(h, { icon: props.labelIcon, size: "sm", color: "inherit" }),
          isDisabled,
        }),
      );
      return withStyleX(
        withThemeProps(field.root(h.div), "switch-field", {
          labelPosition: labelPosition === "end" ? undefined : labelPosition,
          labelSpacing: labelSpacing === "hug" ? undefined : labelSpacing,
        }),
        props.xstyle ?? null,
        {
          width: cssSize(props.width),
        },
      )
        .attrs(help.attrs)
        .children(
          withStyleX(elementOf(h, "div"), [
            styles.container,
            isLabelHidden && styles.containerLabelHidden,
            labelSpacing === "spread" && styles.containerSpread,
            !isDisabled && switchScope,
          ]).children(
            labelPosition === "start" ? labelElement : control,
            labelPosition === "start" ? control : labelElement,
          ),
          box,
          help.tooltip,
          Announcement(h, { message: isLoading ? "Loading" : undefined }),
        );
    },
  });
};
