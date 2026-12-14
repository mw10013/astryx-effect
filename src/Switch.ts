// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Switch`, ported from Astryx 0.7.23 `Switch/Switch.tsx` to an
 * Effect UI view function over the kit's `Field` and `Switch`. The styles are
 * copied from that file, which keeps them private; the label, description
 * and message box are `field.ts`'s.
 *
 * The behavior props, `key`, `props`, `onToggle` and `error`, are the kit's,
 * as `effect/ui/kit/Field` and `effect/ui/kit/Switch` document them. The
 * look props keep Astryx's names. The track is the kit's `<button
 * role="switch">` and the thumb its `thumb` part, where Astryx draws an
 * invisible checkbox over a track; `isRequired` is the kit's `required`.
 *
 * Unlike Astryx's, a disabled switch is natively `disabled`, as the kit makes
 * it, so it leaves the tab order; Astryx keeps it focusable with
 * `aria-disabled`. The track's and thumb's `data-checked` and `data-disabled`
 * are the kit's, empty-valued, where Astryx writes `checked` and `disabled`.
 * A loading switch sends no `onToggle`, where Astryx ignores the change.
 * An invalid field with no `error` names its error "Invalid value", hidden, as
 * `TextInput` does, where Astryx draws nothing.
 *
 * Left out: the touch presentation (the lifted thumb that a finger drags, the
 * cross-fade, the 44 px hit area); the announcement when loading starts; a
 * click on the description toggling the switch.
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

import {
  type FieldLookStatusType,
  type FieldStatusType,
  type FormLayoutDefaults,
  labelStyles,
  resolveOptionality,
  statusColorStyles,
  statusStyles,
} from "./field.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { Spinner } from "./Spinner.ts";
import { switchScope } from "./switchMarkers.stylex";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

export type SwitchSize = "sm" | "md";
export type SwitchLabelPosition = "start" | "end";
export type SwitchLabelSpacing = "hug" | "spread";

// Copied from Astryx 0.7.23 `Switch/Switch.tsx`.
const THUMB_SIZE = {
  sm: { off: 14, on: 16 },
  md: { off: 16, on: 20 },
} as const;

const REDUCED = "@media (prefers-reduced-motion: reduce)";
const FORCED = "@media (forced-colors: active)";
const HOVER = "@media (hover: hover) and (forced-colors: none)";

// Copied from Astryx 0.7.23 `Switch/Switch.tsx`: the size's own thumb unless
// a theme sizes it, and its place at each end of the track.
const thumbWidth = (px: number) =>
  `var(--_switch-thumb-width, ${String(px)}px)`;
const thumbHeight = (px: number) =>
  `var(--_switch-thumb-height, ${String(px)}px)`;
const OFF_PLACE = "calc(50cqb - 50%)";
const ON_TRAVEL = "calc(100cqi - 50cqb - 50%)";
const pressedImage = `linear-gradient(${colorVars["--color-overlay-pressed"]}, ${colorVars["--color-overlay-pressed"]})`;

// Copied from Astryx 0.7.23 `Switch/Switch.tsx`, without the touch padding.
const trackSizeStyles = stylex.create({
  sm: { width: 32, height: 20, padding: 2 },
  md: { width: 40, height: 24, padding: 4 },
});

// Copied from Astryx 0.7.23 `Switch/Switch.tsx`, without the touch rest.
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

// Copied from Astryx 0.7.23 `Switch/Switch.tsx`, without the touch rest.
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

// Copied from Astryx 0.7.23 `Switch/Switch.tsx`.
const labelWrapperSizeStyles = stylex.create({
  sm: { minHeight: 20 },
  md: { minHeight: 24 },
});

// Copied from Astryx 0.7.23 `Switch/Switch.tsx`, without the touch
// presentation's layers.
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
  track: {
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
    backgroundColor: {
      default: colorVars["--color-background-gray"],
      [FORCED]: "Canvas",
      [stylex.when.ancestor(":hover", switchScope)]: {
        [HOVER]: `color-mix(in srgb, ${colorVars["--color-background-gray"]}, ${colorVars["--color-tint-hover"]} 5%)`,
      },
    },
  },
  trackOn: {
    backgroundColor: {
      default: colorVars["--color-accent"],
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
  // Astryx's busy checkbox takes no pointer; here the track is the control.
  trackBusy: {
    pointerEvents: "none",
  },
  thumb: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "50%",
    transitionProperty: "transform, width, height",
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
  /** A spinner in the thumb and `aria-busy`; a click sends nothing. */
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
  disabledMessage: {
    rule: "out-of-scope",
    reason: "A tooltip on the switch, which no caller in the app shows.",
  },
  labelTooltip: {
    rule: "out-of-scope",
    reason: "A tooltip beside the label, which no caller in the app shows.",
  },
  labelIcon: {
    rule: "out-of-scope",
    reason: "An icon before the label, which no caller in the app shows.",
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
  const isDisabled = props.props.disabled === true;
  const isRequired = props.isRequired === true && props.isOptional !== true;
  const isError = props.props.invalid === true;
  const isOn = props.props.checked;
  const status: FieldStatusType | undefined = isError
    ? "error"
    : props.status?.type;
  const message = (isError ? props.error : props.status?.message) ?? "";
  const { description } = props;
  const statusId = h.id("switch-status", props.label);
  return Field.Field(h, {
    key: props.key,
    props: {
      disabled: isDisabled,
      invalid: props.props.invalid,
      described: description !== undefined,
    },
    view: (field) => {
      const track = KitSwitch.Switch(h, {
        props: { ...props.props, required: isRequired },
        onToggle: isLoading ? undefined : props.onToggle,
        view: (parts) =>
          withStyleX(
            withThemeProps(parts.root(field.control(h.button)), "switch", {
              size,
            }),
            [
              styles.track,
              trackSizeStyles[size],
              isOn ? styles.trackOn : styles.trackOff,
              isDisabled && styles.trackDisabled,
              isDisabled && !isOn && styles.trackDisabledOff,
              isLoading && styles.trackBusy,
            ],
          )
            .attr("aria-busy", isLoading ? "true" : undefined)
            .attr(
              "aria-describedby",
              message !== "" && !(isError && !isDisabled)
                ? statusId
                : undefined,
            )
            .children(
              withStyleX(
                withThemeProps(parts.thumb(h.span), "switch-thumb", { size }),
                [
                  styles.thumb,
                  isOn ? thumbOnSizeStyles[size] : thumbOffSizeStyles[size],
                  isOn ? styles.thumbOn : styles.thumbOff,
                ],
              ).children(isLoading && Spinner(h, { size: "sm" })),
            ),
      });
      const control = withStyleX(
        elementOf(h, "div"),
        styles.switchWrapper,
      ).children(track);
      const { marker } = resolveOptionality(props);
      const label = withStyleX(
        withThemeProps(
          withThemeProps(field.label(h.label), "switch-label", {}),
          "field-label",
          {},
        ),
        [
          labelStyles.label,
          isDisabled && labelStyles.labelDisabled,
          isLabelHidden && labelStyles.srOnly,
        ],
      ).children(
        props.label,
        marker !== null &&
          withStyleX(
            elementOf(h, "span"),
            labelStyles.optionalRequired,
          ).children(
            h.span.attr("aria-hidden", "true").children(" ∙ "),
            marker,
          ),
      );
      const labelElement = withStyleX(elementOf(h, "div"), [
        styles.labelWrapper,
        labelWrapperSizeStyles[size],
      ]).children(
        description === undefined
          ? label
          : withStyleX(elementOf(h, "div"), [
              labelStyles.labelGroup,
              isLabelHidden && labelStyles.labelGroupHidden,
            ]).children(
              label,
              withStyleX(field.description(h.span), [
                labelStyles.description,
                isLabelHidden && labelStyles.srOnly,
              ]).children(description),
            ),
      );
      const statusBox =
        status === undefined || message === ""
          ? null
          : withStyleX(
              withThemeProps(
                (isError ? field.error(h.div) : undefined) ??
                  h.div.attr("id", statusId).attr("role", "status"),
                "field-status",
                { type: status, variant: "detached" },
              ),
              [
                statusStyles.base,
                statusStyles.detached,
                statusColorStyles[status],
                styles.statusGap,
              ],
            ).children(
              withStyleX(
                elementOf(h, "span"),
                statusStyles.detachedContent,
              ).children(
                withStyleX(
                  elementOf(h, "span"),
                  statusStyles.detachedIcon,
                ).children(
                  withThemeProps(
                    Icon(h, { icon: status, size: "sm" }),
                    "field-status-icon",
                    { type: status },
                  ),
                ),
                h.span.children(message),
              ),
            );
      // The kit points the switch at its error while invalid, so an error
      // without a message still draws one, hidden, as `TextInput`'s does.
      const fallback =
        isError &&
        message === "" &&
        field
          .error(
            withStyleX(
              elementOf(h, "span"),
              visuallyHiddenStyles.visuallyHidden,
            ),
          )
          ?.attr("role", undefined)
          .children("Invalid value");
      return withStyleX(
        withThemeProps(field.root(h.div), "switch-field", {
          labelPosition: labelPosition === "end" ? undefined : labelPosition,
          labelSpacing: labelSpacing === "hug" ? undefined : labelSpacing,
        }),
        props.xstyle ?? null,
        {
          width:
            typeof props.width === "number"
              ? `${String(props.width)}px`
              : props.width,
        },
      ).children(
        withStyleX(elementOf(h, "div"), [
          styles.container,
          isLabelHidden && styles.containerLabelHidden,
          labelSpacing === "spread" && styles.containerSpread,
          !isDisabled && switchScope,
        ]).children(
          labelPosition === "start" ? labelElement : control,
          labelPosition === "start" ? control : labelElement,
        ),
        fallback,
        statusBox,
      );
    },
  });
};
