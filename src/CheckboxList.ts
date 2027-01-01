// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `CheckboxList` and `CheckboxListItem`: the kit's `CheckboxGroup`
 * inside its `Field`, with the look of Astryx 0.7.35
 * `CheckboxList/CheckboxList.tsx` and `CheckboxList/CheckboxListItem.tsx`.
 * `List/List.tsx`'s and `List/ListItem.tsx`'s styles are copied here.
 *
 * The behavior is the kit's, as `effect/ui/kit/CheckboxGroup`,
 * `effect/ui/kit/Checkbox` and `effect/ui/kit/Field` document it. An item
 * with `parent` is the kit's parent checkbox, where Astryx takes a standalone
 * item's `isChecked` and `onCheck`.
 *
 * Left out: `aria-label` on an item, whose label names it; a required group's
 * native validity, so `isRequired` only marks the label; the disabled
 * message's tooltip, which is a `title` on the group instead.
 */

import { touchHitAreaStyles } from "@astryxdesign/core/internal/touchHitArea.stylex";
import {
  borderVars,
  colorVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as Checkbox from "effect/ui/kit/Checkbox";
import * as CheckboxGroup from "effect/ui/kit/CheckboxGroup";
import type * as Field from "effect/ui/kit/Field";
import type * as View from "effect/ui/View";

import { checkboxBox } from "./CheckboxInput.ts";
import { ChoicePress, choiceStyles, HoldChoice } from "./choiceTouch.ts";
import {
  type FieldLookProps,
  type GroupFieldControl,
  TextField,
} from "./fieldParts.ts";
import { indicatorScope } from "./indicatorMarkers.stylex";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import {
  densityStyles,
  type ItemAlign,
  type ItemDensity,
  itemStyles,
  pressAreaStyles,
} from "./Item.ts";

export type CheckboxListDensity = ItemDensity;
export type CheckboxListItemAlign = ItemAlign;

// Copied from Astryx 0.7.35 `List/List.tsx`.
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

// Copied from Astryx 0.7.35 `List/ListItem.tsx` and `CheckboxList/CheckboxListItem.tsx`.
const rowStyles = stylex.create({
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
  // Not Astryx's: names the checkbox and forwards a click to it, without a
  // box of its own.
  label: {
    display: "contents",
    cursor: "inherit",
    "::before": { content: '""', position: "absolute", inset: 0 },
  },
  // `CheckboxListItem`'s checked row.
  selected: {
    backgroundColor: colorVars["--color-accent-muted"],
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
export interface CheckboxListItemLookProps<M, R = never> {
  readonly isLoading?: boolean | undefined;

  /** Names the row's checkbox; text stays on one line, and a node wraps. */
  readonly label: string | View.Content<M, R>;
  /** Drawn below the label, and describes the checkbox; text stays on one line. */
  readonly description?: View.Input<M, R> | undefined;
  /** Drawn at the row's end. */
  readonly endContent?: View.Input<M, R> | undefined;
  /** How the checkbox and `endContent` sit against the label; `center` by default. */
  readonly align?: CheckboxListItemAlign | undefined;
}

/**
 * One row: the kit checkbox's `value`, `disabled` and `parent`, and its
 * look. A `parent` row's `value` only keys it.
 */
export interface CheckboxListItemProps<
  M,
  R = never,
> extends CheckboxListItemLookProps<M, R> {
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
} satisfies OmittedProps;

const listItem = <M, R>(
  h: Html.H<M>,
  list: CheckboxListProps<M>,
  item: CheckboxListItemProps<M, R>,
  member: GroupFieldControl["member"],
) => {
  const density = list.density ?? "balanced";
  const hasDividers = list.hasDividers === true;
  return Checkbox.Checkbox(h, {
    key: item.value,
    props: {
      value: item.value,
      parent: item.parent,
      disabled: item.disabled,
      readOnly: item.isLoading === true || list.props.readOnly,
    },
    view: (checkbox) => {
      const isInteractive = !list.props.readOnly;
      const isSelected =
        checkbox.checked && !checkbox.disabled && isInteractive;
      const align = item.align ?? "center";
      const isFirstLine = align === "first-line";
      const id = h.id(`checkbox-list-${list.key ?? ""}`, item.value);
      const labelId = `${id}-label`;
      const descriptionId = `${id}-description`;
      const interactive = !checkbox.disabled && !checkbox.readOnly;
      const label = withStyleX(elementOf(h, "label"), [
        rowStyles.label,
        interactive && touchHitAreaStyles.band,
      ]);
      return withStyleX(
        withThemeProps(
          withThemeProps(
            withThemeProps(elementOf(h, "li"), "item", {
              density,
              align,
              disabled: checkbox.disabled ? "disabled" : undefined,
            }),
            "list-item",
            {},
          ),
          "checkbox-list-item",
          {
            selected: isSelected ? "selected" : undefined,
            disabled: checkbox.disabled ? "disabled" : undefined,
          },
        ),
        [
          focusOutlineStyles.focusWithin,
          itemStyles.root,
          densityStyles[density],
          align === "start" && itemStyles.alignStart,
          isFirstLine && itemStyles.alignFirstLine,
          isInteractive && itemStyles.interactive,
          isInteractive && interactionOverlayStyles.backgroundColor,
          checkbox.disabled && itemStyles.disabled,
          hasDividers && rowStyles.withDivider,
          hasDividers && rowStyles.noRadius,
          isSelected && rowStyles.selected,
          !checkbox.disabled && choiceStyles.row,
          touchHitAreaStyles.room,
          touchHitAreaStyles.member,
        ],
      )
        .onMount(HoldChoice())
        .children(
          (interactive ? label.onMount(ChoicePress()) : label).children(
            withStyleX(elementOf(h, "span"), [
              itemStyles.startContent,
              isFirstLine && itemStyles.firstLineSlot,
              !checkbox.disabled && indicatorScope,
            ]).children(
              checkboxBox(
                h,
                checkbox,
                // The label holds the description too, which describes the
                // checkbox and doesn't name it.
                item.description === undefined
                  ? member(h.button)
                  : member(h.button).attrs({
                      "aria-labelledby": labelId,
                      "aria-describedby": descriptionId,
                    }),
                density === "compact" ? "sm" : "md",
                item.isLoading,
              ),
            ),
            withStyleX(elementOf(h, "span"), [
              itemStyles.content,
              pressAreaStyles.interactiveSlot,
              checkbox.disabled && itemStyles.disabledContent,
            ]).children(
              withStyleX(elementOf(h, "span"), [
                itemStyles.label,
                typeof item.label === "string" && itemStyles.singleTruncate,
              ])
                .attr("id", labelId)
                .children(item.label),
              item.description !== undefined &&
                withStyleX(elementOf(h, "span"), [
                  itemStyles.description,
                  typeof item.description === "string" &&
                    itemStyles.singleTruncate,
                ])
                  .attr("id", descriptionId)
                  .children(item.description),
            ),
          ),
          item.endContent !== undefined &&
            withStyleX(elementOf(h, "span"), [
              itemStyles.endContent,
              pressAreaStyles.interactiveSlot,
              isFirstLine && itemStyles.firstLineSlot,
              checkbox.disabled && itemStyles.disabledContent,
            ]).children(item.endContent),
        );
    },
  });
};

/**
 * A labelled group of checkboxes with Astryx's look, over the kit's
 * `CheckboxGroup`. A click anywhere on a row outside another control, or
 * Space on the focused checkbox, toggles it, and the group emits `Updated`
 * with the values to store. The items are the third argument, where Astryx
 * takes `CheckboxListItem` children.
 */
export const CheckboxList = <M, R = never>(
  h: Html.H<M>,
  props: CheckboxListProps<M>,
  items: readonly CheckboxListItemProps<M, R>[],
) => {
  const density = props.density ?? "balanced";
  const hasDividers = props.hasDividers === true;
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
          allValues: items.flatMap((item) =>
            item.parent === true ? [] : [item.value],
          ),
          disabled: isDisabled,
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
            .attr("aria-describedby", describedBy)
            .attr("title", isDisabled ? props.disabledMessage : undefined)
            .children(
              withStyleX(
                withThemeProps(elementOf(h, "ul"), "list", {
                  density,
                  listStyle: "none",
                }),
                [
                  listStyles.list,
                  hasDividers && listStyles.withDividers,
                  hasDividers
                    ? touchHitAreaStyles.blockGroup0
                    : touchHitAreaStyles.blockGroupSpacing05,
                ],
              )
                .attr("role", "list")
                .children(
                  items.map((item) => listItem(h, props, item, member)),
                ),
            ),
      }),
  });
};
