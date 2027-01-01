// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `RadioList` and `RadioListItem`, ported from Astryx 0.7.35
 * `RadioList/RadioList.tsx`, `RadioList/RadioListItem.tsx` and
 * `Indicator/RadioIndicator.tsx` to an Effect UI view function over the
 * kit's `RadioGroup` and `Field`. Each row draws `Item.ts`'s look; the
 * field around the group is `fieldParts.ts`'s, with the label as the group's
 * legend.
 *
 * The behavior props, `key`, `props`, `onEmit`, `error` and each item's
 * `value`, `disabled` and `readOnly`, are the kit's, as
 * `effect/ui/kit/RadioGroup` and `effect/ui/kit/Field` document them. The
 * look props keep Astryx's names.
 *
 * The kit's radio is a `<button role="radio">`, so the button is the circle
 * Astryx draws as its indicator, beside a hidden native `<input>`; the focus
 * ring is the button's own, on the same circle. The kit keeps one radio in
 * the tab order and moves the pick with the arrow keys, as native radios do.
 * A disabled radio, on its own or in a disabled list, is natively `disabled`,
 * as the kit makes it, where Astryx keeps it focusable.
 *
 * A row's label and description are a `<label>` for its radio, so a click on
 * them picks it, where Astryx forwards a click anywhere on the row; the radio
 * is named by the row's label and described by its description, as Astryx's
 * is.
 *
 * Left out: `aria-label` on an item, whose label is text; the
 * disabled message's tooltip, which is a `title` on the group
 * instead.
 */

import { touchHitAreaStyles } from "@astryxdesign/core/internal/touchHitArea.stylex";
import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import type * as Html from "effect/ui/html/Html";
import type * as Field from "effect/ui/kit/Field";
import * as RadioGroup from "effect/ui/kit/RadioGroup";
import type * as View from "effect/ui/View";

import { ChoicePress, choiceStyles, HoldChoice } from "./choiceTouch.ts";
import {
  type FieldLookProps,
  resolveOptionality,
  TextField,
} from "./fieldParts.ts";
import { indicatorScope } from "./indicatorMarkers.stylex";
import { indicatorControl, indicatorOf } from "./indicators.ts";
import {
  elementOf,
  type OmittedProps,
  sharedOmissions,
  type Styled,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { densityStyles, type ItemAlign, itemStyles } from "./Item.ts";

export type RadioListSize = "sm" | "md";
export type RadioListOrientation = "vertical" | "horizontal";

const HOVER = "@media (hover: hover)";
const COARSE = "@media (pointer: coarse)";
const ROUND = "@supports (width: round(1px, 1px))";
const share = (s: string) =>
  `calc((100% + 2 * ${borderVars["--border-width"]}) * ${s})`;

// Copied from Astryx 0.7.35 `RadioList/RadioList.tsx`.
const groupStyles = stylex.create({
  radiogroup: {
    display: "flex",
  },
  vertical: {
    flexDirection: "column",
    gap: spacingVars["--spacing-2"],
  },
  horizontal: {
    flexDirection: "row",
    gap: spacingVars["--spacing-5"],
  },
});

// Copied from Astryx 0.7.35 `RadioList/RadioListItem.tsx`.
const rowStyles = stylex.create({
  root: {
    paddingBlock: 0,
    paddingInline: 0,
    borderRadius: 0,
    minWidth: 0,
    backgroundColor: "transparent",
  },
  press: {
    "--_radio-row-press": {
      default: null,
      ":active": {
        default: colorVars["--color-overlay-pressed"],
        [COARSE]: "var(--choice-press)",
      },
    },
  },
  radioWrapper: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    isolation: "isolate",
  },
  indicatorPressOverlay: {
    "::after": {
      content: '""',
      position: "absolute",
      inset: 0,
      borderRadius: "50%",
      pointerEvents: "none",
      backgroundColor:
        "var(--_radio-row-press, var(--choice-press, transparent))",
    },
  },
});

// Copied from Astryx 0.7.35 `Indicator/RadioIndicator.tsx`, with the
// button's own resets and cursor, which Astryx's hidden input carries.
const circleStyles = stylex.create({
  shape: { borderRadius: "50%" },
  circle: {
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    padding: 0,
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderRadius: "50%",
    cursor: { default: "pointer", ":disabled": "default" },
    transitionProperty: "background-color, border-color",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  unchecked: {
    borderColor: {
      default: colorVars["--color-border-control"],
      [stylex.when.ancestor(":hover", indicatorScope)]: {
        [HOVER]: `color-mix(in srgb, ${colorVars["--color-border-control"]}, ${colorVars["--color-tint-hover"]} 20%)`,
      },
    },
    backgroundColor: {
      default: colorVars["--color-background-surface"],
      [stylex.when.ancestor(":hover", indicatorScope)]: {
        [HOVER]: `color-mix(in srgb, ${colorVars["--color-background-surface"]}, ${colorVars["--color-tint-hover"]} 5%)`,
      },
    },
  },
  checked: {
    borderColor: {
      default: colorVars["--color-accent"],
      [stylex.when.ancestor(":hover", indicatorScope)]: {
        [HOVER]: `color-mix(in srgb, ${colorVars["--color-accent"]}, ${colorVars["--color-tint-hover"]} 15%)`,
      },
    },
    backgroundColor: {
      default: colorVars["--color-accent"],
      [stylex.when.ancestor(":hover", indicatorScope)]: {
        [HOVER]: `color-mix(in srgb, ${colorVars["--color-accent"]}, ${colorVars["--color-tint-hover"]} 15%)`,
      },
    },
  },
  disabled: {
    opacity: 0.5,
    borderColor: {
      default: colorVars["--color-border"],
      [stylex.when.ancestor(":hover", indicatorScope)]: {
        [HOVER]: colorVars["--color-border"],
      },
    },
  },
  disabledUnchecked: {
    backgroundColor: {
      default: colorVars["--color-background-muted"],
      [stylex.when.ancestor(":hover", indicatorScope)]: {
        [HOVER]: colorVars["--color-background-muted"],
      },
    },
  },
  dot: {
    borderRadius: "50%",
    backgroundColor: {
      default: colorVars["--color-on-accent"],
      "@media (forced-colors: active)": "CanvasText",
    },
  },
});

// Copied from Astryx 0.7.35 `Indicator/RadioIndicator.tsx`.
const circleSizeStyles = stylex.create({
  sm: { width: 20, height: 20 },
  md: { width: 24, height: 24 },
});

// Copied from Astryx 0.7.35 `Indicator/RadioIndicator.tsx`.
const dotSizeStyles = stylex.create({
  sm: {
    width: {
      default: share("8 / 20"),
      [ROUND]: `round(${share("8 / 20")}, 1px)`,
    },
    height: {
      default: share("8 / 20"),
      [ROUND]: `round(${share("8 / 20")}, 1px)`,
    },
  },
  md: {
    width: {
      default: share("10 / 24"),
      [ROUND]: `round(${share("10 / 24")}, 1px)`,
    },
    height: {
      default: share("10 / 24"),
      [ROUND]: `round(${share("10 / 24")}, 1px)`,
    },
  },
});

/** What `RadioIndicator` draws, with Astryx's names and values. */
export interface RadioIndicatorProps {
  readonly state: "checked" | "unchecked";
  readonly isDisabled?: boolean | undefined;
  /** `md` by default. */
  readonly size?: RadioListSize | undefined;
}

// Applied after the kit's `radio` part, so Astryx's `data-checked="checked"`
// replaces the kit's empty flag.
const drawCircle = <B extends Styled<B>>(
  element: B,
  { state, isDisabled = false, size = "md" }: RadioIndicatorProps,
) => {
  const isChecked = state === "checked";
  return withStyleX(
    withThemeProps(element, "radio-indicator", {
      size,
      checked: isChecked ? "checked" : undefined,
      disabled: isDisabled ? "disabled" : undefined,
    }),
    [
      circleStyles.circle,
      circleSizeStyles[size],
      isChecked ? circleStyles.checked : circleStyles.unchecked,
      isDisabled && circleStyles.disabled,
      isDisabled && !isChecked && circleStyles.disabledUnchecked,
    ],
  );
};

const drawDot = <M>(h: Html.H<M>, size: RadioListSize) =>
  withStyleX(
    withThemeProps(elementOf(h, "span"), "radio-indicator-dot", { size }),
    [circleStyles.dot, dotSizeStyles[size]],
  );

/**
 * Astryx's `RadioIndicator`: the circle alone, for a control drawn elsewhere.
 * It is Astryx's own drawing under any theme.
 */
export const RadioIndicator = <M>(h: Html.H<M>, props: RadioIndicatorProps) =>
  drawCircle(elementOf(h, "span"), props)
    .attr("aria-hidden", "true")
    .children(props.state === "checked" && drawDot(h, props.size ?? "md"));

/** The props that draw the list, with Astryx's names and values. */
export interface RadioListLookProps extends Omit<
  FieldLookProps,
  "statusVariant"
> {
  readonly labelTooltip?: string | undefined;

  readonly isClearable?: boolean | undefined;
  /** `vertical` by default. */
  readonly orientation?: RadioListOrientation | undefined;
  /** The radios' size, `md` by default. */
  readonly size?: RadioListSize | undefined;
  /** Why the list is disabled, shown as the group's `title` while it is. */
  readonly disabledMessage?: string | undefined;
}

/**
 * The kit's `RadioGroup` options, `Field`'s `invalid` and the text of its
 * error.
 */
export interface RadioListBehaviorProps<M, V extends string> extends Pick<
  View.Child.Options<never, RadioGroup.RadioGroupEvents<V>, M>,
  "key" | "onEmit"
> {
  /**
   * The kit's props, without `items`, which the items argument gives, and
   * `required`, which `isRequired` gives. `invalid` is also the field's.
   */
  readonly props: Omit<RadioGroup.RadioGroupProps<V>, "items" | "required"> &
    Pick<Field.FieldProps, "invalid">;
  /** Message sent when a clearable, selected radio is activated. Set props.value to null to clear it. */
  readonly onClear?: M | undefined;
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
}

export type RadioListProps<M, V extends string = string> = RadioListLookProps &
  RadioListBehaviorProps<M, V>;

export const RadioListOmittedProps = {
  children: {
    rule: "react-runtime",
    reason: "`RadioListItem` elements; the items are the third argument.",
  },
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Picked` event." },
  isDisabled: { rule: "kit-owns-it", reason: "The kit's `props.disabled`." },
  htmlName: { rule: "kit-owns-it", reason: "The kit's `props.name`." },
  containerClassName: {
    rule: "kit-owns-it",
    reason: "`containerXstyle` takes StyleX styles.",
  },
  containerStyle: {
    rule: "kit-owns-it",
    reason: "`containerXstyle` takes StyleX styles.",
  },
  controlClassName: {
    rule: "kit-owns-it",
    reason: "`controlXstyle` takes StyleX styles.",
  },
  controlStyle: {
    rule: "kit-owns-it",
    reason: "`controlXstyle` takes StyleX styles.",
  },
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

/** The props that draw a row, with Astryx's names and values. */
export interface RadioListItemLookProps<M, R = never> {
  /** The row's text, which names its radio. */
  readonly label: string;
  /** Drawn below the label, and describes the radio. */
  readonly description?: View.Input<M, R> | undefined;
  /** Drawn after the radio, before the label. */
  readonly startContent?: View.Input<M, R> | undefined;
  /** Drawn after the label. */
  readonly endContent?: View.Input<M, R> | undefined;
  /** How the radio and `endContent` sit against the label; `center` by default. */
  readonly align?: ItemAlign | undefined;
}

/** One row: the kit's `RadioGroupItem` and its look. */
export type RadioListItemProps<
  M,
  V extends string = string,
  R = never,
> = RadioGroup.RadioGroupItem<V> & RadioListItemLookProps<M, R>;

export const RadioListItemOmittedProps = {
  value: { rule: "kit-owns-it", reason: "The kit's `RadioGroupItem` value." },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's `RadioGroupItem` `disabled`.",
  },
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

/**
 * Makes a radio list whose value and `Picked` event use the supplied
 * string-valued schema, over the kit's `makeRadioGroup`. Make it once at
 * module level: each call makes a new component.
 *
 * Tab reaches the picked radio, or the first when none is; the arrow keys
 * move to the next radio and pick it, wrapping at the ends; a click on a
 * radio or its row's text, or Space, picks it. Each pick emits the kit's
 * `Picked`. The items are the third argument, where Astryx takes
 * `RadioListItem` children.
 *
 * The result carries the kit component it draws as `RadioGroup`. A `Scene`
 * of the caller, where that component is a leaf, sends its events with
 * `childEmit(<made>.RadioGroup, key, event)`.
 */
export const makeRadioList = <V extends string>(options: {
  readonly value: Schema.Codec<V, string>;
}) => {
  const Group = RadioGroup.makeRadioGroup(options);
  const view = <M, R = never>(
    h: Html.H<M>,
    props: RadioListProps<M, V>,
    items: readonly RadioListItemProps<M, V, R>[],
  ) => {
    const size = props.size ?? "md";
    const orientation = props.orientation ?? "vertical";
    const { isRequired } = resolveOptionality(props);
    const themed = indicatorOf(h, "radio");
    // The group around the field, as `Selector` holds its select: the kit's
    // group is generic in its value, which a field's control cannot be.
    return Group(h, {
      key: props.key,
      props: {
        ...props.props,
        required: isRequired,
        items: items.map(({ value, disabled, readOnly }) => ({
          value,
          disabled,
          readOnly,
        })),
      },
      onEmit: props.onEmit,
      view: (radioGroup) =>
        TextField(h, {
          id: "radio-list",
          key: props.key,
          look: { ...props, statusVariant: "detached" },
          props: props.props,
          error: props.error,
          isGroup: true,
          control: ({ group, member, isDisabled, describedBy }) =>
            withStyleX(
              withThemeProps(
                radioGroup.root(group(elementOf(h, "div"))),
                "radio-list",
                { orientation, size },
              ),
              [
                groupStyles.radiogroup,
                orientation === "vertical"
                  ? touchHitAreaStyles.blockGroupSpacing2
                  : touchHitAreaStyles.inlineGroupSpacing5,
                orientation === "vertical"
                  ? groupStyles.vertical
                  : groupStyles.horizontal,
                props.controlXstyle,
              ],
            )
              .attr("title", isDisabled ? props.disabledMessage : undefined)
              .children(
                items.map((item) => {
                  const isItemDisabled = isDisabled || item.disabled === true;
                  const isChecked = props.props.value === item.value;
                  const align = item.align ?? "center";
                  const isFirstLine = align === "first-line";
                  const id = h.id(`radio-list-${props.key ?? ""}`, item.value);
                  const labelId = `${id}-label`;
                  const descriptionId = `${id}-description`;
                  const hasDescription = item.description !== undefined;
                  const radio = member(h.button)
                    .attr("id", id)
                    .attr("aria-labelledby", labelId)
                    .attr(
                      "aria-describedby",
                      [hasDescription ? descriptionId : undefined, describedBy]
                        .filter((part) => part !== undefined)
                        .join(" ") || undefined,
                    );
                  const canClear =
                    props.isClearable === true &&
                    isChecked &&
                    !isItemDisabled &&
                    !props.props.readOnly &&
                    !item.readOnly;
                  const control = radioGroup.radio({
                    element:
                      canClear && props.onClear !== undefined
                        ? radio.on("click", props.onClear)
                        : radio,
                    value: item.value,
                  });
                  const look = {
                    state: isChecked ? "checked" : "unchecked",
                    isDisabled: isItemDisabled,
                    size,
                  } as const;
                  const circle =
                    themed === undefined
                      ? drawCircle(
                          withStyleX(control, focusOutlineStyles.focusVisible),
                          look,
                        ).children(
                          radioGroup.indicator({
                            element: drawDot(h, size),
                            value: item.value,
                          }),
                        )
                      : indicatorControl(
                          h,
                          control,
                          [circleStyles.shape, focusOutlineStyles.focusVisible],
                          themed(h, look),
                        );
                  return withStyleX(
                    withThemeProps(
                      withThemeProps(elementOf(h, "div"), "item", {
                        density: "balanced",
                        align,
                        disabled: isItemDisabled ? "disabled" : undefined,
                      }),
                      "radio-list-item",
                      {
                        size,
                        selected: isChecked ? "selected" : undefined,
                        disabled: isItemDisabled ? "disabled" : undefined,
                      },
                    ),
                    [
                      focusOutlineStyles.focusWithin,
                      itemStyles.root,
                      densityStyles.balanced,
                      align === "start" && itemStyles.alignStart,
                      isFirstLine && itemStyles.alignFirstLine,
                      itemStyles.interactive,
                      interactionOverlayStyles.backgroundColor,
                      isItemDisabled && itemStyles.disabled,
                      !isItemDisabled && indicatorScope,
                      rowStyles.root,
                      !isItemDisabled && rowStyles.press,
                      !isItemDisabled && choiceStyles.row,
                      touchHitAreaStyles.room,
                      touchHitAreaStyles.member,
                    ],
                  )
                    .onMount(HoldChoice())
                    .attr("aria-disabled", isItemDisabled ? "true" : undefined)
                    .children(
                      !isItemDisabled &&
                        !props.props.readOnly &&
                        !item.readOnly &&
                        withStyleX(elementOf(h, "label"), [
                          choiceStyles.band,
                          touchHitAreaStyles.band,
                        ])
                          .attr("aria-hidden", "true")
                          .attr("for", id)
                          .onMount(ChoicePress()),
                      withStyleX(elementOf(h, "span"), [
                        itemStyles.startContent,
                        isFirstLine && itemStyles.firstLineSlot,
                      ]).children(
                        withStyleX(elementOf(h, "div"), [
                          rowStyles.radioWrapper,
                          !isItemDisabled && rowStyles.indicatorPressOverlay,
                        ]).children(circle),
                        item.startContent,
                      ),
                      withStyleX(elementOf(h, "label"), [
                        itemStyles.content,
                        isItemDisabled && itemStyles.disabledContent,
                      ])
                        .attr("for", id)
                        .children(
                          withStyleX(elementOf(h, "span"), itemStyles.label)
                            .attr("id", labelId)
                            .children(item.label),
                          hasDescription &&
                            withStyleX(
                              elementOf(h, "span"),
                              itemStyles.description,
                            )
                              .attr("id", descriptionId)
                              .children(item.description),
                        ),
                      item.endContent !== undefined &&
                        withStyleX(elementOf(h, "span"), [
                          itemStyles.endContent,
                          isFirstLine && itemStyles.firstLineSlot,
                          isItemDisabled && itemStyles.disabledContent,
                        ]).children(item.endContent),
                    );
                }),
              ),
        }),
    });
  };
  return Object.assign(view, { RadioGroup: Group });
};

/** A radio list over string values, as the kit's `RadioGroup`. */
export const RadioList = makeRadioList({ value: Schema.String });
