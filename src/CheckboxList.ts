// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `CheckboxList` and `CheckboxListItem`, ported from Astryx 0.7.19
 * `CheckboxList/CheckboxList.tsx` and `CheckboxList/CheckboxListItem.tsx` to
 * an Effect UI view function over the kit's `CheckboxGroup` and `Field`.
 * Each row draws Astryx's `List` and `Item` looks, copied from
 * `List/List.tsx`, `List/ListItem.tsx` and `Item/Item.tsx`, which keep them
 * private, around this repo's `CheckboxInput`, as Astryx draws a
 * `CheckboxInput` in each row. The field around the list is `field.ts`'s,
 * with the label as the group's legend.
 *
 * The behavior props, `key`, `props`, `onEmit`, `error` and each item's
 * `value`, `parent` and `disabled`, are the kit's, as
 * `effect/ui/kit/CheckboxGroup`, `effect/ui/kit/Checkbox` and
 * `effect/ui/kit/Field` document them. The look props keep Astryx's names.
 * An item with `parent` is the kit's parent checkbox, ticked while every
 * other item is and indeterminate while some are, where Astryx takes a
 * standalone item's `isChecked` and `onCheck`.
 *
 * A row's label and description are a `<label>` for its checkbox, so a
 * click on them toggles it, where Astryx forwards a click anywhere on the
 * row; the checkbox is named by the row's label and described by its
 * description, as Astryx's is.
 *
 * Left out: `aria-label` on an item, whose label is text; the pending
 * spinner; the touch press paint and hit band; a required group's native
 * validity, so `isRequired` only marks the label; the disabled message's
 * tooltip, which is a `title` on the group instead.
 */

import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as CheckboxGroup from "effect/ui/kit/CheckboxGroup";
import type * as Field from "effect/ui/kit/Field";
import type * as View from "effect/ui/View";

import { CheckboxInput } from "./CheckboxInput.ts";
import { type FieldLookProps, TextField } from "./field.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type CheckboxListDensity = "compact" | "balanced" | "spacious";
export type CheckboxListItemAlign = "center" | "start" | "first-line";

// Copied from Astryx 0.7.19 `List/List.tsx`.
const listStyles = stylex.create({
  list: {
    margin: 0,
    paddingInlineStart: 0,
    listStyleType: "none",
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
    overflowInline: "clip",
    isolation: { default: null, "@media (pointer: coarse)": "isolate" },
  },
  withDividers: {
    rowGap: 0,
  },
});

// Copied from Astryx 0.7.19 `Item/Item.tsx` and `List/ListItem.tsx`.
const itemStyles = stylex.create({
  root: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    "--_item-inset-inline": spacingVars["--spacing-2"],
    paddingInline: "var(--_item-inset-inline)",
    "--_item-marker-room": "0px",
    position: "relative",
    boxSizing: "border-box",
    textAlign: "start",
    borderRadius: radiusVars["--radius-element"],
  },
  alignStart: {
    alignItems: "flex-start",
  },
  alignFirstLine: {
    alignItems: "baseline",
  },
  firstLineSlot: {
    alignItems: "center",
    "::before": {
      content: stylex.firstThatWorks('"\u200B" / ""', '"\u200B"'),
      inlineSize: 0,
      overflow: "hidden",
      fontSize: typeScaleVars["--text-body-size"],
      lineHeight: typeScaleVars["--text-body-leading"],
    },
  },
  interactive: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    transitionProperty: "background-color",
    transitionDuration: durationVars["--duration-fast-min"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  disabled: {
    cursor: "default",
    pointerEvents: "none",
  },
  disabledContent: {
    opacity: 0.5,
  },
  content: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
    textAlign: "start",
    // Not Astryx's: the content is a `<label>`, which takes the row's
    // pointer, as Astryx's row does.
    cursor: "inherit",
  },
  label: {
    color: `var(--_item-label-color, ${colorVars["--color-text-primary"]})`,
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
  },
  description: {
    color: `var(--_item-description-color, ${colorVars["--color-text-secondary"]})`,
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
  singleTruncate: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  startContent: {
    flex: "0 0 auto",
    display: "flex",
  },
  endContent: {
    flex: "0 0 auto",
    display: "flex",
    marginInlineStart: "auto",
  },
  withDivider: {
    borderBlockEndWidth: borderVars["--border-width"],
    borderBlockEndStyle: "solid",
    borderBlockEndColor: colorVars["--color-border"],
    ":last-child": {
      borderBlockEndWidth: 0,
    },
  },
  noRadius: {
    borderRadius: 0,
  },
  // `CheckboxListItem`'s checked row.
  selected: {
    backgroundColor: colorVars["--color-accent-muted"],
  },
});

// Copied from Astryx 0.7.19 `Item/Item.tsx`.
const densityStyles = stylex.create({
  compact: {
    paddingBlock: spacingVars["--spacing-1"],
  },
  balanced: {
    paddingBlock: spacingVars["--spacing-2"],
  },
  spacious: {
    paddingBlock: spacingVars["--spacing-3"],
    "--_item-inset-inline": spacingVars["--spacing-3"],
  },
});

/** The props that draw the list, with Astryx's names and values. */
export interface CheckboxListLookProps extends Omit<
  FieldLookProps,
  "statusVariant"
> {
  /** `balanced` by default; `compact` draws small checkboxes. */
  readonly density?: CheckboxListDensity | undefined;
  readonly hasDividers?: boolean | undefined;
  /** Why the list is disabled, shown as the group's `title` while it is. */
  readonly disabledMessage?: string | undefined;
}

/**
 * The kit's `CheckboxGroup` options, `Field`'s `invalid` and the text of its
 * error, and `readOnly` for every checkbox.
 */
export interface CheckboxListBehaviorProps<M> extends Pick<
  View.Child.Options<never, CheckboxGroup.CheckboxGroupEvents, M>,
  "key" | "onEmit"
> {
  /** `allValues` is every item's value but the parent's. */
  readonly props: Omit<CheckboxGroup.CheckboxGroupProps, "allValues"> &
    Pick<Field.FieldProps, "invalid"> & {
      readonly readOnly?: boolean | undefined;
    };
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
}

export type CheckboxListProps<M> = CheckboxListLookProps &
  CheckboxListBehaviorProps<M>;

export const CheckboxListOmittedProps = {
  children: {
    rule: "react-runtime",
    reason: "`CheckboxListItem` elements; the items are the third argument.",
  },
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Updated` event." },
  changeAction: {
    rule: "react-runtime",
    reason:
      "An async handler whose promise drives the pending state; `onEmit` sends a message.",
  },
  isDisabled: { rule: "kit-owns-it", reason: "The kit's `props.disabled`." },
  isReadOnly: {
    rule: "kit-owns-it",
    reason: "`props.readOnly`, each kit checkbox's `readOnly`.",
  },
  containerClassName: {
    rule: "kit-owns-it",
    reason: "`containerXstyle` takes StyleX styles.",
  },
  containerStyle: {
    rule: "kit-owns-it",
    reason: "`containerXstyle` takes StyleX styles.",
  },
  controlClassName: {
    rule: "kit-owns-it",
    reason: "`controlXstyle` takes StyleX styles.",
  },
  controlStyle: {
    rule: "kit-owns-it",
    reason: "`controlXstyle` takes StyleX styles.",
  },
} satisfies OmittedProps;

/** The props that draw a row, with Astryx's names and values. */
export interface CheckboxListItemLookProps<M> {
  /** The row's text, which names its checkbox. */
  readonly label: string;
  /** Drawn below the label, and describes the checkbox; text stays on one line. */
  readonly description?: View.Input<M> | undefined;
  /** Drawn at the row's end. */
  readonly endContent?: View.Input<M> | undefined;
  /** How the checkbox and `endContent` sit against the label; `center` by default. */
  readonly align?: CheckboxListItemAlign | undefined;
}

/**
 * One row: the kit checkbox's `value`, `disabled` and `parent`, and its
 * look. A `parent` row's `value` only keys it.
 */
export interface CheckboxListItemProps<M> extends CheckboxListItemLookProps<M> {
  readonly value: string;
  readonly disabled?: boolean | undefined;
  readonly parent?: boolean | undefined;
}

export const CheckboxListItemOmittedProps = {
  value: { rule: "kit-owns-it", reason: "The kit checkbox's `value`." },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit checkbox's `disabled`.",
  },
  isChecked: {
    rule: "kit-owns-it",
    reason:
      "A `parent` row is the kit's parent checkbox, which the group ticks.",
  },
  onCheck: {
    rule: "kit-owns-it",
    reason:
      "A `parent` row reports to the group, whose `Updated` carries the list.",
  },
  isLoading: {
    rule: "out-of-scope",
    reason: "The spinner in the box that shows `changeAction` pending.",
  },
} satisfies OmittedProps;

/**
 * A labelled group of checkboxes with Astryx's look, over the kit's
 * `CheckboxGroup`. A click on a row's checkbox, label or description, or
 * Space on the focused checkbox, toggles it, and the group emits `Updated`
 * with the values to store. The items are the third argument, where Astryx
 * takes `CheckboxListItem` children.
 */
export const CheckboxList = <M>(
  h: Html.H<M>,
  props: CheckboxListProps<M>,
  items: readonly CheckboxListItemProps<M>[],
) => {
  const density = props.density ?? "balanced";
  const hasDividers = props.hasDividers === true;
  const isReadOnly = props.props.readOnly === true;
  const checkboxSize = density === "compact" ? "sm" : "md";
  const allValues = items.flatMap((item) =>
    item.parent === true ? [] : [item.value],
  );
  return TextField(h, {
    id: "checkbox-list",
    key: props.key,
    look: { ...props, statusVariant: "detached" },
    props: props.props,
    error: props.error,
    isGroup: true,
    control: ({ group, member, isDisabled, describedBy }) =>
      CheckboxGroup.CheckboxGroup(h, {
        props: {
          value: props.props.value,
          allValues,
          disabled: props.props.disabled,
          name: props.props.name,
        },
        onEmit: props.onEmit,
        view: (checkboxGroup) =>
          withStyleX(
            withThemeProps(
              checkboxGroup.root(group(elementOf(h, "div"))),
              "checkbox-list",
              {},
            ),
            [props.controlXstyle],
          )
            .attr("title", isDisabled ? props.disabledMessage : undefined)
            .children(
              withStyleX(
                withThemeProps(elementOf(h, "ul"), "list", {
                  density,
                  listStyle: "none",
                }),
                [listStyles.list, hasDividers && listStyles.withDividers],
              )
                .attr("role", "list")
                .children(
                  items.map((item) => {
                    const isItemDisabled = isDisabled || item.disabled === true;
                    const isChecked =
                      item.parent === true
                        ? allValues.length > 0 &&
                          allValues.every((value) =>
                            props.props.value.includes(value),
                          )
                        : props.props.value.includes(item.value);
                    const isCheckedRow =
                      isChecked && !isItemDisabled && !isReadOnly;
                    const isInteractive = !isReadOnly;
                    const align = item.align ?? "center";
                    const id = h.id("checkbox-list-item", item.value);
                    const labelId = h.id("checkbox-list-label", item.value);
                    const descriptionId = h.id(
                      "checkbox-list-description",
                      item.value,
                    );
                    const hasDescription = item.description !== undefined;
                    const isFirstLine = align === "first-line";
                    return withStyleX(
                      withThemeProps(
                        withThemeProps(elementOf(h, "li"), "item", {
                          density,
                          align,
                          disabled: isItemDisabled ? "disabled" : undefined,
                        }),
                        "list-item",
                        { selected: isCheckedRow ? "selected" : undefined },
                      ),
                      [
                        focusOutlineStyles.focusWithin,
                        itemStyles.root,
                        densityStyles[density],
                        align === "start" && itemStyles.alignStart,
                        isFirstLine && itemStyles.alignFirstLine,
                        isInteractive && itemStyles.interactive,
                        isInteractive &&
                          interactionOverlayStyles.backgroundColor,
                        isItemDisabled && itemStyles.disabled,
                        hasDividers && itemStyles.withDivider,
                        hasDividers && itemStyles.noRadius,
                        isCheckedRow && itemStyles.selected,
                      ],
                    )
                      .attr(
                        "aria-disabled",
                        isItemDisabled ? "true" : undefined,
                      )
                      .children(
                        withStyleX(elementOf(h, "span"), [
                          itemStyles.startContent,
                          isFirstLine && itemStyles.firstLineSlot,
                        ]).children(
                          CheckboxInput(h, {
                            key: item.value,
                            label: item.label,
                            isLabelHidden: true,
                            size: checkboxSize,
                            props: {
                              id,
                              value: item.value,
                              parent: item.parent,
                              disabled: item.disabled,
                              readOnly: isReadOnly,
                            },
                            element: member(h.button)
                              .attr("aria-labelledby", labelId)
                              .attr(
                                "aria-describedby",
                                [
                                  hasDescription ? descriptionId : undefined,
                                  describedBy,
                                ]
                                  .filter((part) => part !== undefined)
                                  .join(" ") || undefined,
                              ),
                          }),
                        ),
                        withStyleX(elementOf(h, "label"), [
                          itemStyles.content,
                          isItemDisabled && itemStyles.disabledContent,
                        ])
                          .attr("for", id)
                          .children(
                            withStyleX(elementOf(h, "span"), [
                              itemStyles.label,
                              itemStyles.singleTruncate,
                            ])
                              .attr("id", labelId)
                              .children(item.label),
                            hasDescription &&
                              withStyleX(elementOf(h, "span"), [
                                itemStyles.description,
                                typeof item.description === "string" &&
                                  itemStyles.singleTruncate,
                              ])
                                .attr("id", descriptionId)
                                .children(item.description),
                          ),
                        item.endContent !== undefined &&
                          withStyleX(elementOf(h, "span"), [
                            itemStyles.endContent,
                            isFirstLine && itemStyles.firstLineSlot,
                            isItemDisabled && itemStyles.disabledContent,
                          ]).children(item.endContent),
                      );
                  }),
                ),
            ),
      }),
  });
};
