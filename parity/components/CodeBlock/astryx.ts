import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  // The port always draws spans. Astryx's default in Chrome paints the same
  // colors through CSS Custom Highlight ranges, whose glyphs antialias a
  // few pixels apart.
  CodeBlock: (node) =>
    createElement(loose(CodeBlock), { ...node.props, highlightMode: "spans" }),
};
