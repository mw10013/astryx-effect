import { Button } from "@astryxdesign/core/Button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSubMenu,
} from "@astryxdesign/core/DropdownMenu";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { createElement, Fragment, type ReactNode } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, menuRows } from "#parity/shared/astryx.ts";

import type { DropdownMenuCaseOption, DropdownMenuRow } from "./cases.ts";

const itemOf = ({ value, disabled, checked, ...row }: DropdownMenuRow) =>
  createElement(
    loose("type" in row ? DropdownMenuCheckboxItem : DropdownMenuItem),
    {
      ...row,
      type: undefined,
      key: value,
      value: checked === true,
      isDisabled: disabled,
    },
  );

const rowOf = (option: DropdownMenuCaseOption, index: number): ReactNode => {
  if (!("type" in option) || option.type === "checkbox") return itemOf(option);
  if (option.type === "group")
    return createElement(
      DropdownMenuGroup,
      { key: `group:${String(index)}`, title: option.title },
      ...option.items.map(itemOf),
    );
  return option.type === "submenu"
    ? createElement(
        loose(DropdownMenuSubMenu),
        {
          key: option.value,
          label: option.label,
          icon: option.icon,
          isDisabled: option.disabled,
          hasSpinner: option.hasSpinner,
        },
        ...option.items.map(itemOf),
      )
    : createElement(
        Fragment,
        { key: `group:${String(index)}` },
        ...menuRows([option]),
      );
};

export const renderers: Renderers = {
  DropdownMenu: ({
    props: {
      trigger,
      button,
      hasChevron,
      items,
      menuWidth,
      placement,
      alignment,
      triggerWidth,
      header,
      footer,
      filterFieldText,
    },
  }) =>
    createElement(
      loose(DropdownMenu),
      {
        menuWidth,
        placement,
        alignment,
        header:
          filterFieldText === undefined
            ? header
            : createElement(TextInput, {
                label: filterFieldText,
                isLabelHidden: true,
                placeholder: filterFieldText,
                value: "",
                onChange: () => undefined,
              }),
        footer,
        ...(button === undefined
          ? {
              renderTrigger: (props: object) =>
                createElement(loose(Button), {
                  ...props,
                  label: trigger,
                  width: triggerWidth,
                }),
            }
          : {
              hasChevron,
              button: {
                ...button,
                label: trigger,
                icon:
                  button.icon &&
                  createElement(Icon, { icon: button.icon, size: "sm" }),
              },
            }),
      },
      ...items.map(rowOf),
    ),
};
