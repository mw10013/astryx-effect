import { CodeBlock } from "astryx-effect/CodeBlock.ts";
import type * as Html from "effect/ui/html/Html";

export const CodeBlockCollapse = <M>(h: Html.H<M>) =>
  CodeBlock(h, {
    title: "releases.ts",
    language: "typescript",
    code: 'export const releases = ["Preview", "Pilot", "General availability"];',
    isCollapsible: true,
    collapsibleThreshold: 1,
  });
