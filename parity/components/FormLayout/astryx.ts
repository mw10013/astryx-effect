import { FormLayout } from "@astryxdesign/core/FormLayout";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  FormLayout: (node, render) =>
    createElement(loose(FormLayout), node.props, ...node.children.map(render)),
};
