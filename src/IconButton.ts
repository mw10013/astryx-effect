// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `IconButton`, ported from Astryx 0.7.35 `IconButton/IconButton.tsx`:
 * a `Button` that is always icon-only.
 */

import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  Button,
  buttonActionOmissions,
  type ButtonBehaviorProps,
  type ButtonLinkProps,
  type ButtonLookProps,
} from "./Button.ts";
import type { ElementOf, OmittedProps } from "./internal.ts";

export interface IconButtonLookProps<M> extends Omit<
  ButtonLookProps<M>,
  | "isIconOnly"
  | "endContent"
  | "icon"
  | "children"
  | "key"
  | "hasTruncateTooltip"
> {
  /** The icon the button draws; `label` names it. */
  readonly icon: View.Content<M> | string;
}

export type IconButtonProps<M> = IconButtonLookProps<M> &
  ButtonBehaviorProps<M>;

export type IconButtonLinkProps<M> = Omit<
  ButtonLinkProps<M>,
  | "isIconOnly"
  | "icon"
  | "endContent"
  | "children"
  | "key"
  | "hasTruncateTooltip"
> &
  Pick<IconButtonLookProps<M>, "icon">;
export type IconButtonAllLookProps<M> = IconButtonLookProps<M> &
  Partial<Pick<ButtonLinkProps<M>, "href" | "target" | "rel">>;

export function IconButton<M>(
  h: Html.H<M>,
  props: IconButtonLinkProps<M>,
): ElementOf<M, "a">;
export function IconButton<M>(
  h: Html.H<M>,
  props: IconButtonProps<M>,
): ElementOf<M, "button">;
export function IconButton<M>(
  h: Html.H<M>,
  props: IconButtonProps<M> | IconButtonLinkProps<M>,
) {
  return Button(h, { ...props, isIconOnly: true });
}

export const IconButtonOmittedProps =
  buttonActionOmissions satisfies OmittedProps;
