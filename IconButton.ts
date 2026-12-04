// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `IconButton`, ported from Astryx 0.7.17 `IconButton/IconButton.tsx`:
 * a `Button` that is always icon-only.
 */

import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { Button, type ButtonProps } from "./Button.ts";
import type { ElementOf } from "./internal.ts";

export interface IconButtonProps<M> extends Omit<
  ButtonProps<M>,
  "isIconOnly" | "endContent" | "icon"
> {
  /** The icon the button draws; `label` names it. */
  readonly icon: View.Content<M> | string;
}

/** A square button that draws only its icon, named by `label`. */
export const IconButton = <M>(
  h: Html.H<M>,
  props: IconButtonProps<M>,
): ElementOf<M, "button"> => Button(h, { ...props, isIconOnly: true });

export { buttonActionOmissions as IconButtonOmittedProps } from "./Button.ts";
