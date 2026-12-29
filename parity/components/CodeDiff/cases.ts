import type { CodeDiffProps } from "#astryx-effect/CodeDiff.ts";
import type { Case, Node } from "#parity/cases.ts";

type Props = Pick<
  CodeDiffProps<never>,
  | "source"
  | "viewMode"
  | "collapsible"
  | "isWrapped"
  | "changeIndicator"
  | "inlineHighlight"
  | "hasLineNumbers"
  | "hasChangeBackground"
>;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly CodeDiff: {
      readonly props: Props;
      readonly children: readonly [];
    };
  }
}

const codeDiff = (props: Partial<Props> = {}): Node => ({
  component: "CodeDiff",
  props: {
    source: {
      path: "src/retries.ts",
      patch:
        "@@ -1,3 +1,3 @@\n export const retry = {\n-  attempts: 3,\n+  attempts: 4,\n };",
    },
    ...props,
  },
  children: [],
});

export const cases: readonly Case[] = [
  {
    id: "code-diff-unified",
    width: 490,
    node: codeDiff(),
    expectedDiff: {
      reason:
        "Linux Chromium rasterizes glyph edges differently in the unified row grid",
      linuxMaxPixels: 51,
    },
  },
  {
    id: "code-diff-split",
    width: 540,
    node: codeDiff({
      viewMode: "split",
      isWrapped: true,
      changeIndicator: "bars",
    }),
  },
  {
    id: "code-diff-plain",
    width: 440,
    node: codeDiff({
      hasLineNumbers: false,
      changeIndicator: "none",
      inlineHighlight: "none",
      hasChangeBackground: false,
    }),
  },
];
