import { Button } from "@astryxdesign/core/Button";
import { Tooltip } from "@astryxdesign/core/Tooltip";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, toAstryxButtonProps } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Tooltip: ({ props: { content, side, align, button } }) =>
    createElement(
      Tooltip,
      {
        content,
        placement: side === "bottom" ? "below" : "above",
        ...(align !== undefined && { alignment: align }),
      },
      createElement(loose(Button), toAstryxButtonProps(button)),
    ),
};
