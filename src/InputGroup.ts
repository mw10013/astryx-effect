// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `InputGroup` and `InputGroupText`, ported from Astryx 0.7.23
 * `InputGroup/InputGroup.tsx` and `InputGroup/InputGroupText.tsx`: an input
 * joined in one row with prefix and suffix addons, such as "$" before a price
 * or a Search button after a query. The field around the row, its label,
 * description and message box, is `field.ts`'s, drawn as a group of members.
 *
 * Astryx's members read the group from React context. Here the members are
 * the third argument, a function of the group, and each member takes it as
 * its `inputGroup`. An input (`TextInput`, `NumberInput`, `Selector`,
 * `MultiSelector`, `Typeahead`, `DateInput` or `TimeInput`) then draws only
 * its bordered box and its popup, named by the group's label and its own,
 * and `Button` joins as an addon. Each takes the group's size unless it sets
 * its own, and is disabled with the group. `InputGroupText` needs nothing
 * from the group, and draws a text or an `Icon` addon.
 *
 * Unlike Astryx's, an input's box and popup sit in a `display: contents`
 * `<div>` that holds the input's place in the row, since a view returns one
 * element.
 *
 * The behavior props, `key`, `props` and `error`, are the kit `Field`'s, as
 * `effect/ui/kit/Field` documents them: `props.disabled` disables the group
 * and its members, and `props.invalid` with `error` is the group's error. The
 * look props keep Astryx's names.
 *
 * Left out: the group's own `aria-describedby`, since the kit points each
 * input at the description and the message instead; `Tokenizer`, which is
 * not ported.
 */

import {
  borderVars,
  colorVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as Field from "effect/ui/kit/Field";
import type * as View from "effect/ui/View";

import { type FieldLookProps, TextField } from "./field.ts";
import {
  INPUT_GROUP_ITEM,
  type InputGroupMember,
  type InputGroupSize,
} from "./inputGroupMember.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { cutTextDirection, truncatedTextStyles } from "./textDirection.ts";
import { inputRowSizeStyles } from "./TextInput.ts";

export type { InputGroupMember, InputGroupSize } from "./inputGroupMember.ts";

// Copied from Astryx 0.7.23 `InputGroup/InputGroup.tsx`.
const groupStyles = stylex.create({
  group: {
    display: "inline-flex",
    alignItems: "stretch",
    backgroundColor: "transparent",
  },
  disabled: {
    cursor: "default",
    opacity: 0.5,
  },
});

// Copied from Astryx 0.7.23 `InputGroup/InputGroupText.tsx`.
const textStyles = stylex.create({
  text: {
    display: "flex",
    alignItems: "center",
    paddingInline: spacingVars["--spacing-2"],
    backgroundColor: colorVars["--color-background-muted"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    color: colorVars["--color-text-secondary"],
    whiteSpace: "nowrap",
    unicodeBidi: "isolate",
    flexShrink: 0,
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderColor: colorVars["--color-border-control"],
    marginInlineStart: {
      default: `calc(-1 * ${borderVars["--border-width"]})`,
      ":first-child": 0,
    },
    borderStartStartRadius: {
      default: 0,
      ":first-child": radiusVars["--radius-element"],
    },
    borderEndStartRadius: {
      default: 0,
      ":first-child": radiusVars["--radius-element"],
    },
    borderStartEndRadius: {
      default: 0,
      ":last-child": radiusVars["--radius-element"],
    },
    borderEndEndRadius: {
      default: 0,
      ":last-child": radiusVars["--radius-element"],
    },
  },
});

/** The props that draw the group, with Astryx's names and values. */
export interface InputGroupLookProps extends Pick<
  FieldLookProps,
  | "label"
  | "isLabelHidden"
  | "description"
  | "isOptional"
  | "isRequired"
  | "formLayout"
> {
  /**
   * The members' size, `md` by default. A member that sets its own size
   * keeps it.
   */
  readonly size?: InputGroupSize | undefined;
  /**
   * A warning or a success, whose `message` draws below the row. The row's
   * border stays; a theme styles it from `data-status`.
   */
  readonly status?: FieldLookProps["status"];
  /** StyleX styles merged after the row's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/** The kit `Field`'s options, and the text of its error. */
export interface InputGroupBehaviorProps {
  /** The kit `Field`'s `key`, for a view that draws several groups. */
  readonly key?: string | undefined;
  /** `Field`'s `disabled`, which disables every member, and `invalid`. */
  readonly props: Pick<Field.FieldProps, "disabled" | "invalid">;
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
}

export type InputGroupProps = InputGroupLookProps & InputGroupBehaviorProps;

export const InputGroupOmittedProps = {
  children: {
    rule: "react-runtime",
    reason:
      "Members that read the group from React context; the third argument draws them, handed the group as each member's `inputGroup`.",
  },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "`Field`'s `props.disabled`, which reaches each member.",
  },
  labelTooltip: {
    rule: "out-of-scope",
    reason: "A tooltip beside the label, which no caller in the app shows.",
  },
} satisfies OmittedProps;

/**
 * A labelled row that joins an input with its addons, with Astryx's look.
 * `members` draws the row's children, each given the group: the input and
 * any `Button` take it as `inputGroup`, and `InputGroupText` draws a text or
 * icon addon.
 */
export const InputGroup = <M>(
  h: Html.H<M>,
  props: InputGroupProps,
  members: (group: InputGroupMember) => View.Children<M, never>,
) => {
  const size = props.size ?? "md";
  return TextField(h, {
    id: "input-group",
    key: props.key,
    look: { ...props, statusVariant: "detached" },
    props: props.props,
    error: props.error,
    isGroup: true,
    control: ({ group, member, status, isDisabled, describedBy }) =>
      withStyleX(
        withThemeProps(group(elementOf(h, "div")), "input-group", {
          size,
          status,
        }),
        [
          groupStyles.group,
          inputRowSizeStyles[size],
          isDisabled && groupStyles.disabled,
          props.xstyle,
        ],
      )
        .attr("aria-disabled", isDisabled ? "true" : undefined)
        .children(
          members({
            label: props.label,
            size,
            isDisabled,
            member,
            describedBy,
          }),
        ),
  });
};

/** The props that draw a text addon, with Astryx's names. */
export interface InputGroupTextProps<M> {
  /** The text or icon the cell draws. */
  readonly children: View.Content<M> | string;
  /** StyleX styles merged after the cell's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const InputGroupTextOmittedProps = {
  className: sharedOmissions.className,
  style: sharedOmissions.style,
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

/**
 * A text addon, such as "$", "https://" or "kg": plain text, not part of the
 * input's name. A string with no right-to-left letter reads left to right on
 * any page, in a span of its own, so the cell's corners still follow the
 * page.
 */
export const InputGroupText = <M>(
  h: Html.H<M>,
  props: InputGroupTextProps<M>,
): ElementOf<M, "div"> => {
  const dir =
    props.children === "" ? undefined : cutTextDirection(props.children);
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "input-group-text", {}),
    [textStyles.text, props.xstyle],
  )
    .attr(INPUT_GROUP_ITEM, "")
    .children(
      dir === "ltr"
        ? withStyleX(elementOf(h, "span"), truncatedTextStyles.pageAlign)
            .attr("dir", dir)
            .children(props.children)
        : props.children,
    );
};
