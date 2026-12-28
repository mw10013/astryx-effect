import { Button } from "@astryxdesign/core/Button";
import { Tooltip } from "@astryxdesign/core/Tooltip";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, toAstryxButtonProps } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Tooltip: ({
    props: {
      content,
      side,
      align,
      disabled,
      maxWidth,
      hasHoverIndication,
      text,
      button,
    },
  }) =>
    createElement(
      Tooltip,
      {
        content,
        placement:
          side === "bottom"
            ? "below"
            : side === "inline-start"
              ? "start"
              : side === "inline-end"
                ? "end"
                : "above",
        ...(disabled === true && { isEnabled: false }),
        ...(hasHoverIndication !== undefined && { hasHoverIndication }),
        ...(maxWidth !== undefined && { maxWidth }),
        ...(align !== undefined && { alignment: align }),
      },
      text ?? createElement(loose(Button), toAstryxButtonProps(button)),
    ),
};
