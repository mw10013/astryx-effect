import { dracula, githubLight } from "@astryxdesign/core/theme/syntax";

import type { SyntaxThemeDefinition } from "#astryx-effect/SyntaxTheme.ts";
import type { Case, Node } from "#parity/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly SyntaxTheme: {
      readonly props: { readonly theme: SyntaxThemeDefinition };
      readonly children: readonly [Node];
    };
  }
}

const DIFF = [
  "@@ -1,2 +1,2 @@",
  "-const start = 0; // from zero",
  '+const start = parse("1");',
  " export { start };",
].join("\n");

export const cases: readonly Case[] = [dracula, githubLight].map((theme) => ({
  id: `syntax-theme-${theme.name}`,
  width: 560,
  node: {
    component: "SyntaxTheme",
    props: { theme },
    children: [
      {
        component: "CodeBlock",
        props: { code: DIFF, language: "typescript", isDiff: true },
        children: [],
      },
    ],
  },
}));
