import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Markdown } from "@astryxdesign/core/Markdown";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Markdown: ({ props: { hasSpanCode, ...props } }) =>
    createElement(loose(Markdown), {
      ...props,
      autolink: "gfm",
      // The port draws code in spans, whose glyphs antialias apart from the
      // highlight ranges Astryx's own `code` part paints.
      ...(hasSpanCode === true && {
        components: {
          code: ({ code, language }: { code: string; language?: string }) =>
            createElement(
              "div",
              {
                className: "astryx-markdown-codeblock",
                style: { maxWidth: "100%" },
              },
              createElement(loose(CodeBlock), {
                code,
                language,
                isWrapped: true,
                highlightMode: "spans",
                style: { minWidth: "min(680px, 100%)" },
              }),
            ),
        },
      }),
    }),
};
