import { Button } from "@astryxdesign/core/Button";
import {
  DropdownMenu,
  DropdownMenuItem,
} from "@astryxdesign/core/DropdownMenu";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, menuRows } from "#parity/shared/astryx.ts";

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
      // The shared rows, with a plain row's own props added.
      ...menuRows(items).map((node, index) => {
        const option = items[index];
        return option === undefined || "type" in option
          ? node
          : createElement(loose(DropdownMenuItem), {
              key: option.value,
              label: option.label,
              isDisabled: option.disabled,
              variant: option.variant,
              endContent: option.endContent,
              icon: option.icon,
              description: option.description,
              href: option.href,
              target: option.target,
              rel: option.rel,
              hasCloseOnSelect: option.hasCloseOnSelect,
            });
      }),
    ),
};
