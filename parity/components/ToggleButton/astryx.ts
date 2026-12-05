import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ToggleButton: ({ props: { props, ...look } }) =>
    createElement(loose(ToggleButton), {
      ...look,
      isPressed: props.pressed,
      isDisabled: props.disabled,
      onPressedChange: () => undefined,
    }),
};
