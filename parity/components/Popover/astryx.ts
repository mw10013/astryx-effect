import { Button } from "@astryxdesign/core/Button";
import { Popover } from "@astryxdesign/core/Popover";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, toAstryxButtonProps } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Popover: ({ props: { button, content, ...look } }, render) =>
    createElement(
      loose(Popover),
      { ...look, content: render(content) },
      createElement(loose(Button), toAstryxButtonProps(button)),
    ),
};
