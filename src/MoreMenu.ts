// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `MoreMenu`, ported from Astryx 0.7.35 `MoreMenu/MoreMenu.tsx`: a
 * `DropdownMenu` that hangs off an icon-only `IconButton` drawing the
 * registry's `moreHorizontal` glyph, with a `Tooltip` that shows `label`.
 *
 * The behavior props, `key`, `props` and `onEmit`, are `DropdownMenu`'s,
 * the kit `Menu`'s: the caller owns `open`, the kit's `items` are the rows'
 * labels and states, `props.disabled` turns the trigger off, and
 * `props.side` and `props.align` place the menu. The look props keep
 * Astryx's names; `items` lays out the rows as `DropdownMenu`'s does, at the
 * trigger's `size`, as Astryx sizes them. As in Astryx, `xstyle` and the
 * `astryx-more-menu` class go on the menu.
 *
 * Left out: the bottom sheet, and the trigger's host `data-*` attributes.
 */

import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import type { ButtonSize, ButtonVariant } from "./Button.ts";
import { dropdownMenuOfSize, type DropdownMenuProps } from "./DropdownMenu.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  type ElementOf,
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { Tooltip } from "./Tooltip.ts";

/** The props that draw the menu and its trigger, with Astryx's names. */
export interface MoreMenuLookProps<M> {
  /** The rows in order, with dividers; every kit item in order when left out. */
  readonly items?: DropdownMenuProps<M>["items"];
  /** The trigger's accessible name and tooltip; `More options` by default. */
  readonly label?: string | undefined;
  /** The trigger's variant, `ghost` by default. */
  readonly variant?: ButtonVariant | undefined;
  /** The trigger's size, `md` by default. */
  readonly size?: ButtonSize | undefined;
  /** Drawn in place of the three-dot glyph. */
  readonly icon?: View.Content<M> | string | undefined;
  /**
   * The caller's `h.button` for the trigger, to set its attributes or make it
   * a toolbar's item: `toolbar.button({ element: h.button, value })`.
   */
  readonly triggerElement?: ElementOf<M, "button"> | undefined;
  /** StyleX styles merged after the menu's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** `DropdownMenu`'s `key`, `props` and `onEmit`, the kit `Menu`'s. */
export type MoreMenuProps<M> = MoreMenuLookProps<M> &
  Pick<DropdownMenuProps<M>, "key" | "props" | "onEmit">;

export const MoreMenuOmittedProps = {
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's `props.disabled`, which turns the trigger off.",
  },
  placement: { rule: "kit-owns-it", reason: "The kit's `props.side`." },
  alignment: { rule: "kit-owns-it", reason: "The kit's `props.align`." },
  presentation: {
    rule: "out-of-scope",
    reason: "The bottom sheet; the kit's popup is the one presentation.",
  },
  isMenuOpen: { rule: "kit-owns-it", reason: "The kit's `props.open`." },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedOpen` and `RequestedClose` events.",
  },
} satisfies OmittedProps;

// Copied from Astryx 0.7.35 `DropdownMenu/DropdownMenu.tsx`: the built-in
// trigger's fill while its menu is open.
const styles = stylex.create({
  triggerOpen: {
    backgroundImage: `linear-gradient(${colorVars["--color-overlay-pressed"]}, ${colorVars["--color-overlay-pressed"]})`,
  },
});

const ICON_SIZE = { sm: "sm", md: "sm", lg: "md" } as const;

/** A three-dot button that opens a menu of actions. */
export const MoreMenu = <M>(h: Html.H<M>, props: MoreMenuProps<M>) => {
  const label = props.label ?? "More options";
  const size = props.size ?? "md";
  return Tooltip(h, {
    key: props.key,
    content: label,
    props: { disabled: props.props.disabled },
    view: (tooltip) =>
      dropdownMenuOfSize(
        h,
        {
          props: props.props,
          onEmit: props.onEmit,
          items: props.items,
          element: withStyleX(
            withThemeProps(elementOf(h, "div"), "more-menu", {}),
            [props.xstyle],
          ),
          renderTrigger: ({ trigger, open }) =>
            IconButton(h, {
              label,
              variant: props.variant ?? "ghost",
              size,
              icon:
                props.icon ??
                Icon(h, { icon: "moreHorizontal", size: ICON_SIZE[size] }),
              xstyle: open && styles.triggerOpen,
              tooltip: tooltip.trigger,
              element: trigger({
                element: props.triggerElement ?? elementOf(h, "button"),
              }),
            }),
        },
        size,
      ),
  });
};
