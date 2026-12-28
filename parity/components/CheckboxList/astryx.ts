import {
  CheckboxList,
  CheckboxListItem,
} from "@astryxdesign/core/CheckboxList";
import { createElement, useState } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { loose } from "#parity/shared/astryx.ts";

const toAstryxCheckboxListProps = ({
  props,
  error,
  status,
  ...look
}: NodeOf<"CheckboxList">["props"]) => ({
  ...look,
  isDisabled: props.disabled,
  isReadOnly: props.readOnly,
  status: props.invalid === true ? { type: "error", message: error } : status,
});

/**
 * The list and its rows. Astryx's select-all row is a standalone item, which
 * a list holds only without a `value`, so a list with a `parent` row draws
 * every row standalone: the parent ticked while every other row is,
 * indeterminate while some are, and turning them all on or off.
 */
const checkboxList = (
  node: NodeOf<"CheckboxList">,
  value: readonly string[],
  onChange: (value: string[]) => void,
) => {
  const hasParent = node.children.some((item) => item.props.parent === true);
  const all = node.children.flatMap((item) =>
    item.props.parent === true ? [] : [item.props.value],
  );
  const ticked = all.filter((one) => value.includes(one)).length;
  return createElement(
    loose(CheckboxList),
    {
      ...toAstryxCheckboxListProps(node.props),
      ...(hasParent ? {} : { value, onChange }),
    },
    ...node.children.map(({ props: { isLabelNode, ...props } }) => {
      const { parent, disabled, value: itemValue, ...text } = props;
      const look = {
        ...text,
        label:
          isLabelNode === true
            ? createElement("span", {}, text.label)
            : text.label,
      };
      return createElement(
        loose(CheckboxListItem),
        hasParent
          ? parent === true
            ? {
                ...look,
                key: itemValue,
                isDisabled: disabled,
                isChecked:
                  ticked === all.length && all.length > 0
                    ? true
                    : ticked > 0
                      ? "indeterminate"
                      : false,
                onCheck: () => {
                  onChange(ticked === all.length ? [] : all);
                },
              }
            : {
                ...look,
                key: itemValue,
                isDisabled: disabled,
                isChecked: value.includes(itemValue),
                onCheck: (checked: boolean) => {
                  onChange(
                    checked
                      ? [...value, itemValue]
                      : value.filter((one) => one !== itemValue),
                  );
                },
              }
          : {
              ...look,
              key: itemValue,
              value: itemValue,
              isDisabled: disabled,
            },
      );
    }),
  );
};

export const renderers: Renderers = {
  CheckboxList: (node) =>
    checkboxList(node, node.props.props.value, () => undefined),
};

/** The list with its value in state, as the gallery draws it. */
const LiveCheckboxList = ({
  node,
}: {
  readonly node: NodeOf<"CheckboxList">;
}) => {
  const [value, setValue] = useState<string[]>([...node.props.props.value]);
  return checkboxList(node, value, setValue);
};

export const liveRenderers: Renderers = {
  CheckboxList: (node) => createElement(LiveCheckboxList, { node }),
};
