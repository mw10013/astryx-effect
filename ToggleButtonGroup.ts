// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ToggleButtonGroup` and its `ToggleButton` items, ported from
 * Astryx 0.7.17 `ToggleButton/ToggleButtonGroup.tsx` and
 * `ToggleButton/ToggleButton.tsx`, and drawn on the kit's `ToggleGroup`. The
 * styles are copied from those files, which keep them private. A toggle
 * button is Astryx's ghost `Button`, so each item is this folder's `Button`
 * with the kit's `item` part as its `element`; the button's pressed fill
 * follows the part's `aria-pressed`.
 *
 * The behavior props, `props`, `onEmit` and each item's `value` and
 * `disabled`, are the kit's, as `effect/ui/kit/ToggleGroup` documents them:
 * one tab stop, the arrow keys, and `Toggled` with the value asked for. The
 * look props keep Astryx's names.
 *
 * Left out: the touch press that tracks across the toggles, and its wider
 * touch target; a standalone `ToggleButton` outside a group.
 */

import type { ButtonSize } from "@astryxdesign/core/Button";
import {
  fontWeightVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import type * as Html from "effect/ui/html/Html";
import * as ToggleGroup from "effect/ui/kit/ToggleGroup";
import type * as View from "effect/ui/View";

import { buttonWithContent } from "./Button.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

// Copied from Astryx 0.7.17 `ToggleButton/ToggleButtonGroup.tsx`.
const groupStyles = stylex.create({
  group: {
    display: "inline-flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    maxWidth: "100%",
  },
  vertical: {
    flexDirection: "column",
    flexWrap: "nowrap",
    alignItems: "stretch",
  },
});

// Copied from Astryx 0.7.17 `ToggleButton/ToggleButton.tsx`. The width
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

/** The props that draw the group, with Astryx's names and values. */
export interface ToggleButtonGroupLookProps {
  /** The group's `aria-label`, never drawn. */
  readonly label: string;
  /** Each button's size, `md` by default. */
  readonly size?: ButtonSize | undefined;
  /** StyleX styles merged after the group's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/**
 * The kit's `ToggleGroup` options: `props` without `items`, which the items
 * argument gives, `onEmit` and `key`.
 */
export interface ToggleButtonGroupBehaviorProps<
  M,
  V extends string,
> extends Pick<
  View.Child.Options<never, ToggleGroup.ToggleGroupEvents<V>, M>,
  "key" | "onEmit"
> {
  readonly props: Omit<ToggleGroup.ToggleGroupProps<V>, "items">;
}

export type ToggleButtonGroupProps<
  M,
  V extends string = string,
> = ToggleButtonGroupLookProps & ToggleButtonGroupBehaviorProps<M, V>;

export const ToggleButtonGroupOmittedProps = {
  children: {
    rule: "react-runtime",
    reason: "`ToggleButton` elements; the items are the third argument.",
  },
  type: {
    rule: "kit-owns-it",
    reason: "The kit's `props.multiple`; `single` is its default.",
  },
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Toggled` event." },
  orientation: {
    rule: "kit-owns-it",
    reason: "The kit's `props.orientation`.",
  },
  isDisabled: { rule: "kit-owns-it", reason: "The kit's `props.disabled`." },
} satisfies OmittedProps;

/** The props that draw a toggle button, with Astryx's names. */
export interface ToggleButtonLookProps<M> {
  /** The visible text, or the `aria-label` when `isIconOnly`. */
  readonly label: string;
  /** Drawn before the label. */
  readonly icon?: View.Content<M> | string | undefined;
  /** A square button that draws only `icon`, named by `label`. */
  readonly isIconOnly?: boolean | undefined;
}

/** One toggle button: the kit's `ToggleGroupItem` and its look. */
export type ToggleButtonProps<
  M,
  V extends string = string,
> = ToggleGroup.ToggleGroupItem<V> & ToggleButtonLookProps<M>;

export const ToggleButtonOmittedProps = {
  value: { rule: "kit-owns-it", reason: "The kit's `ToggleGroupItem` value." },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's `ToggleGroupItem` `disabled`.",
  },
  isPressed: {
    rule: "kit-owns-it",
    reason: "The kit's `props.value` holds the pressed values.",
  },
  onPressedChange: {
    rule: "kit-owns-it",
    reason: "The kit's `Toggled` event.",
  },
  pressedChangeAction: {
    rule: "react-runtime",
    reason:
      "An async handler run in a React transition; `Toggled` sends a message.",
  },
  size: {
    rule: "out-of-scope",
    reason: "The group's `size` sizes every button.",
  },
  elevation: {
    rule: "out-of-scope",
    reason: "A floating toggle's shadow; a grouped toggle rests flat.",
  },
  isLoading: {
    rule: "out-of-scope",
    reason: "No toggle in the app waits on its own action.",
  },
  pressedIcon: {
    rule: "out-of-scope",
    reason: "No toggle in the app changes its icon when pressed.",
  },
  children: {
    rule: "out-of-scope",
    reason: "Custom content in place of the label; `label` and `icon` draw it.",
  },
  tooltip: {
    rule: "out-of-scope",
    reason: "No toggle in the app has a tooltip.",
  },
} satisfies OmittedProps;

/**
 * Makes a toggle button group whose values and `Toggled` event use the
 * supplied string-valued schema, over the kit's `makeToggleGroup`. Make it
 * once at module level: each call makes a new component.
 *
 * The items are the third argument, where Astryx takes `ToggleButton`
 * children. Each draws as Astryx's ghost button, its label semibold while
 * pressed.
 */
export const makeToggleButtonGroup = <V extends string>(options: {
  readonly value: Schema.Codec<V, string>;
}) => {
  const Group = ToggleGroup.makeToggleGroup(options);
  return <M>(
    h: Html.H<M>,
    props: ToggleButtonGroupProps<M, V>,
    items: readonly ToggleButtonProps<M, V>[],
  ) =>
    Group(h, {
      key: props.key,
      props: {
        ...props.props,
        items: items.map(({ value, disabled }) => ({ value, disabled })),
      },
      onEmit: props.onEmit,
      view: (group) =>
        group
          .root(
            withStyleX(
              withThemeProps(elementOf(h, "div"), "toggle-button-group", {}),
              [
                groupStyles.group,
                group.orientation === "vertical" && groupStyles.vertical,
                props.xstyle,
              ],
            ).attr("aria-label", props.label),
          )
          .children(
            items.map((item) => {
              const isPressed = group.value.includes(item.value);
              const isIconOnly = item.isIconOnly === true;
              const label = (text: string) =>
                withStyleX(elementOf(h, "span"), labelStyles.wrapper).children(
                  withStyleX(elementOf(h, "span"), [
                    labelStyles.visible,
                    isPressed && labelStyles.pressed,
                  ]).children(text),
                  withStyleX(elementOf(h, "span"), labelStyles.widthReservation)
                    .attr("aria-hidden", "true")
                    .children(text),
                );
              return buttonWithContent(
                h,
                {
                  label: item.label,
                  variant: "ghost",
                  size: props.size,
                  icon: item.icon,
                  isIconOnly,
                  element: withThemeProps(
                    group.item({ element: h.button, value: item.value }),
                    "toggle-button",
                    {
                      isPressed: isPressed ? "true" : "false",
                      elevation: "none",
                      grouped: "grouped",
                    },
                  ),
                },
                isIconOnly ? undefined : label(item.label),
              );
            }),
          ),
    });
};

/** A toggle button group over string values, as the kit's `ToggleGroup`. */
export const ToggleButtonGroup = makeToggleButtonGroup({
  value: Schema.String,
});
