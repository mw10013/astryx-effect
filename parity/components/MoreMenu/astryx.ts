import { MoreMenu } from "@astryxdesign/core/MoreMenu";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  MoreMenu: ({ props: { items, ...props } }) =>
    createElement(loose(MoreMenu), {
      ...props,
      items: items.map((option) =>
        "type" in option
          ? option
          : {
              id: option.value,
              label: option.label,
              isDisabled: option.disabled,
              variant: option.variant,
              endContent: option.endContent,
            },
      ),
    }),
};
