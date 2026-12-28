import type { Case } from "#parity/cases.ts";
import { W } from "#parity/shared/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Blockquote: {
      readonly props: { readonly cite?: string | undefined };
      readonly children: readonly string[];
    };
  }
}

const QUOTE =
  "Design is not just what it looks like and feels like. Design is how it works.";

export const cases: readonly Case[] = [
  {
    id: "blockquote",
    width: W,
    node: { component: "Blockquote", props: {}, children: [QUOTE] },
  },
  {
    id: "blockquote-cite",
    width: W,
    node: {
      component: "Blockquote",
      props: { cite: "Steve Jobs" },
      children: [QUOTE],
    },
  },
];
