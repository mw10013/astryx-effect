import type { StackElement } from "#astryx-effect/Stack.ts";
import type { VStackProps as PortVStackProps } from "#astryx-effect/VStack.ts";
import type { Case, Child } from "#parity/cases.ts";
import {
  CROSS,
  GAPS,
  hstack,
  LONG,
  MAIN,
  text,
  three,
  vstack,
  W,
} from "#parity/shared/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly VStack: {
      // Without `xstyle`, which each host compiles on its own; any tag.
      readonly props: Omit<PortVStackProps<StackElement>, "xstyle">;
      readonly children: readonly Child[];
    };
  }
}

export const cases: readonly Case[] = [
  ...GAPS.map((gap) => ({
    id: `vstack-gap-${String(gap)}`,
    width: W,
    node: vstack({ gap }, ...three()),
  })),
  ...CROSS.map((hAlign) => ({
    id: `vstack-halign-${hAlign}`,
    width: W,
    node: vstack({ gap: 1, hAlign }, ...three()),
  })),
  ...MAIN.map((vAlign) => ({
    id: `vstack-valign-${vAlign}`,
    width: W,
    node: vstack({ height: 160, vAlign }, ...three()),
  })),
  // The aliases: `align` for `hAlign`, `justify` for `vAlign`.
  ...CROSS.map((align) => ({
    id: `vstack-align-${align}`,
    width: W,
    node: vstack({ gap: 1, align }, ...three()),
  })),
  ...MAIN.map((justify) => ({
    id: `vstack-justify-${justify}`,
    width: W,
    node: vstack({ height: 160, justify }, ...three()),
  })),
  {
    id: "vstack-sizes",
    width: W,
    node: vstack(
      { width: 200, minHeight: 120, maxWidth: "50%", hAlign: "end" },
      ...three(),
    ),
  },
  {
    // The text after the stack shows through any overflow the stack lets out.
    id: "vstack-scrollable",
    width: W,
    node: vstack(
      {},
      vstack(
        { height: 60, isScrollable: true, gap: 2 },
        ...three(),
        text("Four"),
      ),
      text("After the stack"),
    ),
  },
  {
    id: "vstack-nested",
    width: W,
    node: vstack(
      { gap: 3, padding: 2 },
      text("Heading", { type: "display-3" }),
      hstack(
        { gap: 1, vAlign: "center" },
        text("Label", { type: "label" }),
        text("supporting", { type: "supporting" }),
      ),
      text(LONG, { maxLines: 2 }),
    ),
  },
];
