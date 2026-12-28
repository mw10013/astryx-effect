import { PowerSearch } from "@astryxdesign/core/PowerSearch";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  PowerSearch: ({ props: { props, error, status, startIcon, ...look } }) =>
    createElement(loose(PowerSearch), {
      ...look,
      startIcon:
        startIcon === undefined || typeof startIcon === "string"
          ? startIcon
          : glyphComponent(startIcon),
      filters: props.filters,
      isDisabled: props.disabled,
      isReadOnly: props.readOnly,
      status:
        props.invalid === true ? { type: "error", message: error } : status,
      onChange: () => undefined,
    }),
};
