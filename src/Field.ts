// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Field`, ported from Astryx 0.7.35 `Field/Field.tsx` over the
 * kit's `Field`: a label, a description and a message around a group of
 * controls, such as a grid of `SelectableCard`s, or a `FileInput` beside its
 * buttons. A single input needs none: each input port draws its own field.
 *
 * The content sits in the kit's `group` part, a `role="group"` named by the
 * label and described by the description and the message, where Astryx leaves
 * the caller to wire the ids. The kit describes a group's members instead, on
 * its `member` part, which the ports used as content don't take.
 *
 * `key`, `props` and `error` are the kit's. `props.disabled` greys the label
 * and hides the error; it does not reach the content, so disable the controls
 * too.
 *
 * Left out: a `sm` or `lg` control's own overlap with an `attached` message,
 * which here is always the `md` one.
 */

import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as KitField from "effect/ui/kit/Field";
import type * as View from "effect/ui/View";

import {
  type FieldLookProps as FieldPartsLookProps,
  TextField,
} from "./fieldParts.ts";
import {
  elementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
} from "./internal.ts";

const styles = stylex.create({
  // The column Astryx's own wrapper lays the content in.
  group: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
  },
});

/** The props that draw the field, with Astryx's names and values. */
export interface FieldLookProps extends Omit<
  FieldPartsLookProps,
  "containerXstyle" | "controlXstyle"
> {
  /** StyleX styles merged after the field's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit `Field`'s options, and the text of its error. */
export interface FieldBehaviorProps {
  /** The kit `Field`'s `key`, for a view that draws several fields. */
  readonly key?: string | undefined;
  readonly props?:
    | Pick<KitField.FieldProps, "disabled" | "invalid">
    | undefined;
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
}

export type FieldProps = FieldLookProps & FieldBehaviorProps;

const groupOnly = {
  rule: "out-of-scope",
  reason:
    "For a label on one control, which each input port draws itself; the label here always names a group.",
} as const;

const fieldIds = {
  rule: "kit-owns-it",
  reason: "The field makes its ids and points the group at them.",
} as const;

export const FieldOmittedProps = {
  children: { rule: "kit-owns-it", reason: "The third argument." },
  inputID: groupOnly,
  isGroupLabel: groupOnly,
  labelID: fieldIds,
  descriptionID: fieldIds,
  isDisabled: { rule: "kit-owns-it", reason: "The kit's `props.disabled`." },
  labelIcon: {
    rule: "out-of-scope",
    reason: "An icon before the label, which no caller in the app shows.",
  },
  labelTooltip: {
    rule: "out-of-scope",
    reason: "A tooltip beside the label, which no caller in the app shows.",
  },
  className: {
    rule: "kit-owns-it",
    reason: "`xstyle` takes StyleX styles.",
  },
  style: {
    rule: "kit-owns-it",
    reason: "`xstyle` takes StyleX styles.",
  },
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

/** A labelled group of controls, which `content` draws. */
export const Field = <M, R = never>(
  h: Html.H<M>,
  props: FieldProps,
  content: View.Input<M, R>,
) =>
  TextField(h, {
    id: "field",
    key: props.key,
    look: { ...props, containerXstyle: props.xstyle },
    props: props.props ?? {},
    error: props.error,
    isGroup: true,
    describesGroup: true,
    control: ({ group, describedBy }) =>
      withStyleX(group(elementOf(h, "div")), styles.group)
        .attr("aria-describedby", describedBy)
        .children(content),
  });
