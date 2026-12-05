import { IconButton } from "@astryxdesign/core/IconButton";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, toAstryxButtonProps } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  IconButton: (node) =>
    createElement(loose(IconButton), toAstryxButtonProps(node.props)),
};
