import {
  ToggleButton,
  ToggleButtonGroup,
} from "@astryxdesign/core/ToggleButton";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ToggleButtonGroup: ({ props: { props, items, ...look } }) =>
    createElement(
      loose(ToggleButtonGroup),
      {
        ...look,
        ...(props.multiple === true
          ? { type: "multiple", value: props.value }
          : { type: "single", value: props.value[0] ?? null }),
        orientation: props.orientation,
        isDisabled: props.disabled,
        onChange: () => undefined,
      },
      ...items.map(({ disabled, ...item }) =>
        createElement(loose(ToggleButton), {
          ...item,
          isDisabled: disabled,
          key: item.value,
        }),
      ),
    ),
};
