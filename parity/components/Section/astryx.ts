import { Section } from "@astryxdesign/core/Section";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Section: (node, render) =>
    createElement(loose(Section), node.props, ...node.children.map(render)),
};
