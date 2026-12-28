// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `FieldStatus`, ported from Astryx 0.7.35
 * `FieldStatus/FieldStatus.tsx`: the message box a field draws below its
 * control, on its own, such as an error summary beside a form's button.
 *
 * The box is the live region, `role="alert"` for an error and `role="status"`
 * otherwise, as the fields' own message boxes are. Astryx's box has no role:
 * it speaks through live regions that stay on the page.
 *
 * Left out: the entry animation; the direction marks around a message on a
 * right-to-left page.
 */

import type * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import {
  type FieldStatusType,
  type FieldStatusVariant,
  statusBox,
} from "./fieldParts.ts";
import { elementOf, type ElementOf, type OmittedProps } from "./internal.ts";

export type { FieldStatusType, FieldStatusVariant } from "./fieldParts.ts";

export interface FieldStatusProps {
  readonly type: FieldStatusType;
  readonly message: string;
  /**
   * `attached`, the default, tucks under the control above it; `detached`
   * stands apart, with its own icon.
   */
  readonly variant?: FieldStatusVariant | undefined;
  /** StyleX styles merged after the box's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const FieldStatusOmittedProps = {
  id: {
    rule: "kit-owns-it",
    reason: 'The caller chains `.attr("id", …)` on the returned builder.',
  },
} satisfies OmittedProps;

/** A status message. Returns the box's builder, its message already drawn. */
export const FieldStatus = <M>(
  h: Html.H<M>,
  props: FieldStatusProps,
): ElementOf<M, "div"> =>
  statusBox(
    h,
    elementOf(h, "div").attr(
      "role",
      props.type === "error" ? "alert" : "status",
    ),
    { ...props, variant: props.variant ?? "attached" },
  );
