// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ToggleButtonGroup` and its `ToggleButton` items, ported from
 * Astryx 0.7.35 `ToggleButton/ToggleButtonGroup.tsx` and
 * `ToggleButton/ToggleButton.tsx`, and drawn on the kit's `ToggleGroup`. The
 * group's styles are copied from the first, which keeps them private. Each
 * item is `ToggleButton.ts`'s toggle button with the kit's `item` part as its
 * `element`; the button's pressed fill follows the part's `aria-pressed`.
 *
 * The behavior props, `props`, `onEmit` and each item's `value` and
 * `disabled`, are the kit's, as `effect/ui/kit/ToggleGroup` documents them:
 * one tab stop, the arrow keys, and `Toggled` with the value asked for. The
 * look props keep Astryx's names.
 *
 * Left out: tracking a held press across toggles.
 */

import type { ButtonSize } from "@astryxdesign/core/Button";
import { touchHitAreaStyles } from "@astryxdesign/core/internal/touchHitArea.stylex";
import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import type * as Html from "effect/ui/html/Html";
import * as ToggleGroup from "effect/ui/kit/ToggleGroup";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { type ToggleButtonLookProps, toggleButtonOn } from "./ToggleButton.ts";
import { Tooltip, type TooltipTrigger } from "./Tooltip.ts";

// Copied from Astryx 0.7.35 `ToggleButton/ToggleButtonGroup.tsx`.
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

/** A drawn toggle of the group, under its item's value. */
export interface DrawnToggle<M, V extends string = string> {
  readonly value: V;
  readonly content: View.Content<M>;
}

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
  /**
   * Lays out the drawn toggles, for a layout between them and the group, such
   * as an `OverflowList`. Pass `disabled` on an item the layout hides, so the
   * tab stop and the arrow keys skip it.
   */
  readonly renderItems?:
    | ((toggles: readonly DrawnToggle<M, V>[]) => View.Input<M>)
    | undefined;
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

/** One toggle button: the kit's `ToggleGroupItem` and its look. */
export type ToggleButtonGroupItem<
  M,
  V extends string = string,
> = ToggleGroup.ToggleGroupItem<V> &
  Pick<ToggleButtonLookProps<M>, "label" | "icon" | "isIconOnly">;

/**
 * Makes a toggle button group whose values and `Toggled` event use the
 * supplied string-valued schema, over the kit's `makeToggleGroup`. Make it
 * once at module level: each call makes a new component.
 *
 * The items are the third argument, where Astryx takes `ToggleButton`
 * children. Each draws as Astryx's ghost button, its label semibold while
 * pressed.
 *
 * The result carries the kit component it draws as `ToggleGroup`. A `Scene`
 * of the caller, where that component is a leaf, sends its events with
 * `childEmit(<made>.ToggleGroup, key, event)`.
 */
export const makeToggleButtonGroup = <V extends string>(options: {
  readonly value: Schema.Codec<V, string>;
}) => {
  const Group = ToggleGroup.makeToggleGroup(options);
  const view = <M>(
    h: Html.H<M>,
    props: ToggleButtonGroupProps<M, V>,
    items: readonly ToggleButtonGroupItem<M, V>[],
  ) =>
    Group(h, {
      key: props.key,
      props: {
        ...props.props,
        items: items.map(({ value, disabled }) => ({ value, disabled })),
      },
      onEmit: props.onEmit,
      view: (group) => {
        const toggles = items.map((item) => {
          const draw = (tooltip?: TooltipTrigger) =>
            toggleButtonOn(
              h,
              { ...item, size: props.size, tooltip },
              {
                element: group.item({ element: h.button, value: item.value }),
                isPressed: group.value.includes(item.value),
                isGrouped: true,
              },
            );
          return {
            value: item.value,
            content: item.isIconOnly
              ? Tooltip(h, {
                  key: `toggle-group:${item.value}`,
                  content: item.label,
                  view: ({ trigger }) => draw(trigger),
                })
              : draw(),
          };
        });
        return group
          .root(
            withStyleX(
              withThemeProps(elementOf(h, "div"), "toggle-button-group", {}),
              [
                groupStyles.group,
                group.orientation === "vertical"
                  ? touchHitAreaStyles.blockGroupSpacing1
                  : touchHitAreaStyles.inlineGroupSpacing1,
                group.orientation === "vertical" && groupStyles.vertical,
                props.xstyle,
              ],
            ).attr("aria-label", props.label),
          )
          .children(
            props.renderItems === undefined
              ? toggles.map(({ content }) => content)
              : props.renderItems(toggles),
          );
      },
    });
  return Object.assign(view, { ToggleGroup: Group });
};

/** A toggle button group over string values, as the kit's `ToggleGroup`. */
export const ToggleButtonGroup = makeToggleButtonGroup({
  value: Schema.String,
});
