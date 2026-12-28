// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ButtonGroup`, its look ported from Astryx 0.7.35
 * `ButtonGroup/ButtonGroup.tsx` and drawn on the kit's `Toolbar`: buttons
 * joined into one surface. The styles are copied, since Astryx keeps them
 * private.
 *
 * The behavior props, `key` and `props`, are the kit's, as
 * `effect/ui/kit/Toolbar` documents them: one tab stop, the arrow keys, and
 * the disabled items. So the group's role is the kit's `toolbar`, the ARIA
 * pattern for buttons that share a tab stop, where Astryx's is `group`.
 *
 * Left out: the touch press that
 * tracks across the buttons, and its wider touch target.
 */

import type { ButtonSize } from "@astryxdesign/core/Button";
import { radiusVars, shadowVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import * as KitToolbar from "effect/ui/kit/Toolbar";
import type * as View from "effect/ui/View";

import type { ButtonGroupMember } from "./buttonGroupMember.ts";
import {
  elementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type { ButtonGroupMember } from "./buttonGroupMember.ts";

// Copied from Astryx 0.7.35 `ButtonGroup/ButtonGroup.tsx`.
const styles = stylex.create({
  group: {
    display: "inline-flex",
    alignItems: "stretch",
  },
  vertical: {
    flexDirection: "column",
  },
});

// Copied from Astryx 0.7.35 `ButtonGroup/ButtonGroup.tsx`.
const elevationStyles = stylex.create({
  none: { boxShadow: "none" },
  low: {
    boxShadow: shadowVars["--shadow-low"],
    borderRadius: radiusVars["--radius-element"],
  },
  med: {
    boxShadow: shadowVars["--shadow-med"],
    borderRadius: radiusVars["--radius-element"],
  },
  high: {
    boxShadow: shadowVars["--shadow-high"],
    borderRadius: radiusVars["--radius-element"],
  },
});

/** The props that draw the group, with Astryx's names and values. */
export interface ButtonGroupLookProps {
  /** The group's `aria-label`, never drawn. */
  readonly label: string;
  /** Each button's size unless it sets its own, `md` by default. */
  readonly size?: ButtonSize | undefined;
  /** The resting shadow under the whole group, `none` by default. */
  readonly elevation?: keyof typeof elevationStyles | undefined;
  /** StyleX styles merged after the group's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit `Toolbar`'s `key`, and its `props` without `groups`. */
export interface ButtonGroupProps<M>
  extends
    ButtonGroupLookProps,
    Pick<View.Child.Options<never, never, M>, "key"> {
  readonly props: Omit<KitToolbar.ToolbarProps, "groups">;
}

export const ButtonGroupOmittedProps = {
  children: {
    rule: "react-runtime",
    reason:
      "Buttons that read the group from context; the third argument draws them.",
  },
  orientation: {
    rule: "kit-owns-it",
    reason: "The kit's `props.orientation`.",
  },
  isDisabled: { rule: "kit-owns-it", reason: "The kit's `props.disabled`." },
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

/**
 * Buttons joined into one surface. `props.items` lists them in order by
 * `value`, and `members` draws them: `member(value)` is what the item's
 * `Button` or `IconButton` takes as `buttonGroup`, beside its `onPress`, or
 * beside the `element` of a popup's trigger, as a split button's menu is. A
 * popup opens on its own layer, so also pass it
 * `disabled: member(value).isDisabled` when its item can be disabled.
 */
export const ButtonGroup = <M, R = never>(
  h: Html.H<M>,
  props: ButtonGroupProps<M>,
  members: (
    member: (value: string) => ButtonGroupMember,
  ) => View.Children<M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const { items } = props.props;
  const size = props.size ?? "md";
  const elevation = props.elevation ?? "none";
  return KitToolbar.Toolbar(h, {
    key: props.key,
    props: props.props,
    view: (toolbar) => {
      const { orientation } = toolbar;
      return toolbar
        .root(
          withStyleX(
            withThemeProps(elementOf(h, "div"), "button-group", {
              size,
              orientation,
              elevation,
            }),
            [
              styles.group,
              orientation === "vertical" && styles.vertical,
              elevationStyles[elevation],
              props.xstyle,
            ],
          ),
        )
        .attr("aria-label", props.label)
        .children(
          members((value) => ({
            orientation,
            size,
            isFirst: items[0]?.value === value,
            isLast: items.at(-1)?.value === value,
            isDisabled: toolbar.isDisabled(value),
            link: (element) => toolbar.link({ element, value }),
            part: (element) => toolbar.button({ element, value }),
          })),
        );
    },
  });
};
