// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `IconButton`, ported from Astryx 0.7.19 `IconButton/IconButton.tsx`:
 * a `Button` that is always icon-only.
 */

import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  Button,
  buttonActionOmissions,
  type ButtonBehaviorProps,
  type ButtonLookProps,
} from "./Button.ts";
import type { ElementOf, OmittedProps } from "./internal.ts";

export interface IconButtonLookProps<M> extends Omit<
  ButtonLookProps<M>,
  "isIconOnly" | "endContent" | "icon"
> {
  /** The icon the button draws; `label` names it. */
  readonly icon: View.Content<M> | string;
}

export type IconButtonProps<M> = IconButtonLookProps<M> &
  ButtonBehaviorProps<M>;

/** A square button that draws only its icon, named by `label`. */
export const IconButton = <M>(
  h: Html.H<M>,
  props: IconButtonProps<M>,
): ElementOf<M, "button"> => Button(h, { ...props, isIconOnly: true });

export const IconButtonOmittedProps = {
  ...buttonActionOmissions,
  href: {
    rule: "out-of-scope",
    reason:
      "Link mode, which `Button` ports; an icon link is the caller's `h.a`.",
  },
  target: { rule: "out-of-scope", reason: "Belongs to `href`." },
  rel: { rule: "out-of-scope", reason: "Belongs to `href`." },
} satisfies OmittedProps;
