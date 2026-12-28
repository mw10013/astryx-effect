import { Button } from "@astryxdesign/core/Button";
import { ComplexSelector } from "@astryxdesign/core/ComplexSelector";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ComplexSelector: (
    { props: { props, error, status, startIcon, content, button, ...look } },
    render,
  ) =>
    createElement(loose(ComplexSelector), {
      ...look,
      value: null,
      // The port's trigger is named by its label, then its value, and a
      // state finds its target by name.
      "aria-label":
        button === undefined
          ? `${look.label} ${look.triggerLabel ?? ""}`
          : undefined,
      startIcon:
        startIcon === undefined || typeof startIcon === "string"
          ? startIcon
          : glyphComponent(startIcon),
      isDisabled: props?.disabled,
      status:
        props?.invalid === true ? { type: "error", message: error } : status,
      renderTrigger:
        button === undefined
          ? undefined
          : (trigger: object) =>
              createElement(loose(Button), { label: button, ...trigger }),
      children: () => render(content),
    }),
};
