import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  CodeBlock: (node) =>
    createElement(loose(CodeBlock), {
      ...node.props,
      highlightMode: node.props.highlightMode ?? "spans",
    }),
};
