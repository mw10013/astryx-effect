import { Button } from "@astryxdesign/core/Button";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, toAstryxButtonProps } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Button: (node) =>
    createElement(loose(Button), toAstryxButtonProps(node.props)),
  ButtonLink: (node) => createElement(loose(Button), node.props),
  ButtonTooltip: ({ props: { tooltip, button } }) =>
    createElement(loose(Button), { ...toAstryxButtonProps(button), tooltip }),
};
