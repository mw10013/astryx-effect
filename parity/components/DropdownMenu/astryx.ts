import { Button } from "@astryxdesign/core/Button";
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSubMenu,
} from "@astryxdesign/core/DropdownMenu";
import { createElement, Fragment } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, menuRows } from "#parity/shared/astryx.ts";

import type { DropdownMenuRow } from "./cases.ts";

const itemOf = ({ value, disabled, ...row }: DropdownMenuRow) =>
  createElement(loose(DropdownMenuItem), {
    ...row,
    key: value,
    isDisabled: disabled,
  });

export const renderers: Renderers = {
  DropdownMenu: ({
    props: { trigger, items, menuWidth, placement, alignment, triggerWidth },
  }) =>
    createElement(
      loose(DropdownMenu),
      {
        menuWidth,
        placement,
        alignment,
        renderTrigger: (props: object) =>
          createElement(loose(Button), {
            ...props,
            label: trigger,
            width: triggerWidth,
          }),
      },
      ...items.map((option, index) => {
        if (!("type" in option)) return itemOf(option);
        return option.type === "submenu"
          ? createElement(
              loose(DropdownMenuSubMenu),
              {
                key: option.value,
                label: option.label,
                icon: option.icon,
                isDisabled: option.disabled,
              },
              ...option.items.map(itemOf),
            )
          : createElement(
              Fragment,
              { key: `group:${String(index)}` },
              ...menuRows([option]),
            );
      }),
    ),
};
