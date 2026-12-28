import { Field } from "@astryxdesign/core/Field";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Field: (
    { props: { props, error, formLayout: _, ...look }, children },
    render,
  ) =>
    createElement(
      loose(Field),
      {
        ...look,
        inputID: "field",
        isGroupLabel: true,
        isDisabled: props?.disabled,
        status:
          props?.invalid === true
            ? { type: "error", message: error }
            : look.status,
      },
      ...children.map(render),
    ),
};
