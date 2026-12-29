// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx 0.7.35 SelectableCardGroup on the kit's Field, RadioGroup and
 * CheckboxGroup. Tab skips disabled cards.
 */

import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as Checkbox from "effect/ui/kit/Checkbox";
import * as CheckboxGroup from "effect/ui/kit/CheckboxGroup";
import * as RadioGroup from "effect/ui/kit/RadioGroup";
import type * as View from "effect/ui/View";

import { type FieldLookProps, TextField } from "./fieldParts.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import {
  drawSelectableCard,
  selectableCardControl,
  type SelectableCardLookProps,
} from "./SelectableCard.ts";

const styles = stylex.create({
  group: {
    display: "flex",
    flexWrap: "wrap",
    gap: spacingVars["--spacing-3"],
  },
  vertical: {
    flexDirection: "column",
    flexWrap: "nowrap",
  },
});

export interface SelectableCardGroupLookProps extends Pick<
  FieldLookProps,
  | "label"
  | "isLabelHidden"
  | "description"
  | "containerXstyle"
  | "controlXstyle"
> {
  readonly type?: "single" | "singleClearable" | "multiple" | undefined;
  readonly orientation?: "horizontal" | "vertical" | undefined;
}

type Single<M> = Pick<
  View.Child.Options<never, RadioGroup.RadioGroupEvents, M>,
  "key" | "onEmit"
> & {
  readonly type?: "single" | "singleClearable" | undefined;
  readonly props: Omit<RadioGroup.RadioGroupProps, "items">;
  readonly onClear?: M | undefined;
};

type Multiple<M> = Pick<
  View.Child.Options<never, CheckboxGroup.CheckboxGroupEvents, M>,
  "key" | "onEmit"
> & {
  readonly type: "multiple";
  readonly props: Omit<CheckboxGroup.CheckboxGroupProps, "allValues">;
};

export type SelectableCardGroupProps<M> = SelectableCardGroupLookProps &
  (Single<M> | Multiple<M>);

export interface SelectableCardGroupItem<
  M,
  R = never,
> extends SelectableCardLookProps<M> {
  readonly value: string;
  readonly disabled?: boolean | undefined;
  readonly children?: View.Input<M, R>;
}

export const SelectableCardGroupOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "Pass the cards as the third argument.",
  },
  value: { rule: "kit-owns-it", reason: "The kit's props.value." },
  onChange: {
    rule: "kit-owns-it",
    reason:
      "The kit's Picked or Updated event, with onClear for a clearable radio.",
  },
  isDisabled: { rule: "kit-owns-it", reason: "The kit's props.disabled." },
  htmlName: { rule: "kit-owns-it", reason: "The kit's props.name." },
  containerClassName: { rule: "kit-owns-it", reason: "Use containerXstyle." },
  containerStyle: { rule: "kit-owns-it", reason: "Use containerXstyle." },
  controlClassName: { rule: "kit-owns-it", reason: "Use controlXstyle." },
  controlStyle: { rule: "kit-owns-it", reason: "Use controlXstyle." },
} satisfies OmittedProps;

export const SelectableCardGroup = <M, R = never>(
  h: Html.H<M>,
  options: SelectableCardGroupProps<M>,
  items: readonly SelectableCardGroupItem<M, R>[],
) => {
  const type = options.type ?? "single";
  const orientation = options.orientation ?? "horizontal";
  return TextField(h, {
    id: "selectable-card-group",
    key: options.key,
    look: options,
    props: options.props,
    isGroup: true,
    describesGroup: true,
    control: ({ group, member, isDisabled, describedBy }) => {
      const root = withStyleX(
        withThemeProps(group(elementOf(h, "div")), "selectable-card-group", {
          orientation,
          type,
          disabled: isDisabled ? "disabled" : undefined,
        }),
        [
          styles.group,
          orientation === "vertical" && styles.vertical,
          options.controlXstyle,
        ],
      ).attr("aria-describedby", describedBy);
      if (options.type === "multiple") {
        return CheckboxGroup.CheckboxGroup(h, {
          props: { ...options.props, disabled: isDisabled },
          onEmit: options.onEmit,
          view: (checkboxGroup) =>
            checkboxGroup
              .root(root)
              .attr("aria-disabled", isDisabled ? "true" : undefined)
              .children(
                items.map((item) =>
                  Checkbox.Checkbox(h, {
                    key: item.value,
                    props: { value: item.value, disabled: item.disabled },
                    view: (checkbox) =>
                      drawSelectableCard(
                        h,
                        item,
                        checkbox.root(
                          member(selectableCardControl(h, item.label)),
                        ),
                        {
                          kind: "checkbox",
                          isSelected: checkbox.checked,
                          isDisabled: checkbox.disabled,
                        },
                        item.children,
                      ),
                  }),
                ),
              ),
        });
      }
      return RadioGroup.RadioGroup(h, {
        props: {
          ...options.props,
          disabled: isDisabled,
          items: items.map(({ value, disabled }) => ({ value, disabled })),
        },
        onEmit: options.onEmit,
        view: (radioGroup) =>
          radioGroup.root(root).children(
            items.map((item) => {
              const isSelected = options.props.value === item.value;
              const isItemDisabled = isDisabled || item.disabled === true;
              const control = member(selectableCardControl(h, item.label));
              const canClear =
                type === "singleClearable" &&
                isSelected &&
                !isItemDisabled &&
                !options.props.readOnly &&
                options.onClear !== undefined;
              return drawSelectableCard(
                h,
                item,
                radioGroup.radio({
                  element: canClear
                    ? control.on("click", options.onClear)
                    : control,
                  value: item.value,
                }),
                { kind: "radio", isSelected, isDisabled: isItemDisabled },
                item.children,
              ).key(item.value);
            }),
          ),
      });
    },
  });
};
