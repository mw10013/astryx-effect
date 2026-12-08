import type { HStackProps as PortHStackProps } from "#astryx-effect/HStack.ts";
import type { StackElement } from "#astryx-effect/Stack.ts";
import type { Case, Child } from "#parity/cases.ts";
import {
  CROSS,
  GAPS,
  hstack,
  MAIN,
  tall,
  text,
  three,
  W,
} from "#parity/shared/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly HStack: {
      // Without `xstyle`, which each host compiles on its own; any tag.
      readonly props: Omit<PortHStackProps<StackElement>, "xstyle">;
      readonly children: readonly Child[];
    };
  }
}

export const cases: readonly Case[] = [
  ...GAPS.map((gap) => ({
    id: `hstack-gap-${String(gap)}`,
    width: W,
    node: hstack({ gap }, ...three()),
  })),
  ...CROSS.map((vAlign) => ({
    id: `hstack-valign-${vAlign}`,
    width: W,
    node: hstack({ gap: 2, vAlign }, ...tall()),
  })),
  ...MAIN.map((hAlign) => ({
    id: `hstack-halign-${hAlign}`,
    width: W,
    node: hstack({ hAlign }, ...three()),
  })),
  {
    id: "hstack-wrap",
    width: 160,
    node: hstack(
      { gap: 2, wrap: "wrap" },
      ...["Alpha", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot"].map((word) =>
        text(word),
      ),
    ),
  },
  {
    id: "hstack-wrap-reverse",
    width: 160,
    node: hstack(
      { gap: 2, wrap: "wrap-reverse" },
      ...["Alpha", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot"].map((word) =>
        text(word),
      ),
    ),
  },
  // The aliases, which `hAlign` and `vAlign` override.
  {
    id: "hstack-justify-between",
    width: W,
    node: hstack({ justify: "between" }, ...three()),
  },
  {
    id: "hstack-align-end",
    width: W,
    node: hstack({ gap: 2, align: "end" }, ...tall()),
  },
  {
    id: "hstack-halign-over-justify",
    width: W,
    node: hstack({ hAlign: "end", justify: "start" }, ...three()),
  },
  {
    id: "hstack-height",
    width: W,
    node: hstack({ gap: 2, height: 120, align: "center" }, ...three()),
  },
  {
    // Wider than the case, so it scrolls.
    id: "hstack-scrollable",
    width: 160,
    node: hstack(
      { gap: 2, isScrollable: true },
      ...["Alpha", "Bravo", "Charlie", "Delta"].map((word) => text(word)),
    ),
  },
  {
    id: "hstack-as-ul",
    width: W,
    node: hstack({ gap: 2, as: "ul" }, ...three()),
  },
];
