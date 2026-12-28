/**
 * A row of menus, such as File, Edit and View along the top of an editor:
 * the kit's `Menubar`. Astryx has no menubar, so its look comes from the
 * nearest parts here: the triggers are ghost `Button`s spaced as a `Toolbar`
 * spaces its own, an open one takes the fill of `TopNavMenu`'s open trigger,
 * and each menu is a `DropdownMenu`, as wide at least as a `ContextMenu`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Menubar` documents it, and so
 * are `key` and `props`. The caller owns which menu is open, as for any
 * `DropdownMenu`: keep it as one value, and on `RequestedClose` clear it only
 * while it still names the menu that asks.
 */

import type { ButtonSize } from "@astryxdesign/core/Button";
import { colorVars, spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitMenubar from "effect/ui/kit/Menubar";
import type * as View from "effect/ui/View";

import { Button } from "./Button.ts";
import { dropdownMenuOfSize, type DropdownMenuProps } from "./DropdownMenu.ts";
import { elementOf, withStyleX, withThemeProps } from "./internal.ts";

const styles = stylex.create({
  bar: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
  },
  vertical: {
    flexDirection: "column",
    alignItems: "stretch",
  },
  verticalTrigger: {
    justifyContent: "flex-start",
  },
  triggerOpen: {
    backgroundColor: colorVars["--color-overlay-hover"],
  },
});

/** One menu of the bar: `DropdownMenu`'s options, with a `label` for its trigger. */
export interface MenubarMenuProps<M> extends Omit<
  DropdownMenuProps<M>,
  "renderTrigger" | "key"
> {
  /** The trigger's text, and the menu's `key` unless it has one. */
  readonly label: string;
  readonly key?: string | undefined;
}

export interface MenubarProps<M> extends Pick<
  View.Child.Options<KitMenubar.MenubarProps, never, M>,
  "key" | "props"
> {
  /** The bar's accessible name. */
  readonly label: string;
  /** The triggers' height and the rows' padding, `md` by default. */
  readonly size?: ButtonSize | undefined;
  /** StyleX styles merged after the bar's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit's `Menubar`, with a `DropdownMenu` for each of `menus`. */
export const Menubar = <M>(
  h: Html.H<M>,
  props: MenubarProps<M>,
  menus: readonly MenubarMenuProps<M>[],
): View.Child<M> => {
  const size = props.size ?? "md";
  return KitMenubar.Menubar(h, {
    key: props.key,
    props: props.props,
    view: (menubar) => {
      const isVertical = menubar.orientation === "vertical";
      return menubar
        .root(
          withStyleX(withThemeProps(elementOf(h, "div"), "menubar", { size }), [
            styles.bar,
            isVertical && styles.vertical,
            props.xstyle,
          ]),
        )
        .attr("aria-label", props.label)
        .children(
          menus.map(({ label, ...menu }) =>
            dropdownMenuOfSize(
              h,
              {
                menuWidth: 160,
                ...menu,
                key: menu.key ?? label,
                renderTrigger: ({ trigger, open }) =>
                  Button(h, {
                    label,
                    variant: "ghost",
                    size,
                    element: trigger({ element: elementOf(h, "button") }),
                    xstyle: [
                      isVertical && styles.verticalTrigger,
                      open && styles.triggerOpen,
                    ],
                  }),
              },
              size,
            ),
          ),
        );
    },
  });
};
