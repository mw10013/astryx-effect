import { defineSyntaxTheme } from "@astryxdesign/core/theme/syntax";
import { CodeBlock } from "astryx-effect/CodeBlock.ts";
import { SyntaxTheme } from "astryx-effect/SyntaxTheme.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const paper = defineSyntaxTheme({
  name: "paper",
  tokens: {
    keyword: ["#9F1239", "#FDA4AF"],
    string: ["#166534", "#86EFAC"],
    comment: ["#78716C", "#A8A29E"],
    number: ["#9A3412", "#FDBA74"],
    function: ["#1E40AF", "#93C5FD"],
    type: ["#6B21A8", "#D8B4FE"],
    variable: ["#292524", "#F5F5F4"],
    operator: ["#57534E", "#D6D3D1"],
    constant: ["#9A3412", "#FDBA74"],
    tag: ["#9F1239", "#FDA4AF"],
    attribute: ["#115E59", "#5EEAD4"],
    property: ["#115E59", "#5EEAD4"],
    punctuation: ["#57534E", "#D6D3D1"],
    background: ["#FAF7F0", "#292524"],
  },
});

const CODE = `const total = items.reduce((sum, item) => sum + item.price, 0);
return \`Total: \${total}\`;`;

export const SyntaxThemeOwn = <M>(h: Html.H<M>) =>
  VStack(h, { width: "100%" }).children(
    SyntaxTheme(h, {
      theme: paper,
      view: (own) => CodeBlock(own, { code: CODE, language: "typescript" }),
    }),
  );
