import { CodeBlock } from "#astryx-effect/CodeBlock.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  // Astryx draws Copy by default; the port draws it with a press to send.
  CodeBlock: (h, node) =>
    CodeBlock(h, {
      ...node.props,
      hasCopyButton: node.props.hasCopyButton ?? true,
    }),
};
