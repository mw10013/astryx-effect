// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `NavIcon`, ported from Astryx 0.7.19 `NavIcon/NavIcon.tsx`: a
 * circle in the accent color, the height of a medium control, that holds an
 * icon as a nav heading's logo. The styles are copied, since Astryx keeps
 * them private.
 */

import { colorVars, sizeVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

// Copied from Astryx 0.7.19 `NavIcon/NavIcon.tsx`.
const styles = stylex.create({
  base: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "50%",
    backgroundColor: colorVars["--color-accent"],
    color: colorVars["--color-on-accent"],
    flexShrink: 0,
    width: sizeVars["--size-element-md"],
    height: sizeVars["--size-element-md"],
  },
});

export interface NavIconProps<M> {
  /** The icon in the circle, such as an `Icon`. */
  readonly icon: View.Input<M>;
  /** StyleX styles merged after the circle's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const NavIconOmittedProps = {} satisfies OmittedProps;

/** A nav heading's logo with Astryx's look. Returns the `<span>` builder. */
export const NavIcon = <M>(
  h: Html.H<M>,
  props: NavIconProps<M>,
): ElementOf<M, "span"> =>
  withStyleX(withThemeProps(elementOf(h, "span"), "nav-icon", {}), [
    styles.base,
    props.xstyle,
  ]).children(props.icon);
