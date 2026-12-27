import type { StackElement } from "#astryx-effect/Stack.ts";
import type { VStackProps as PortVStackProps } from "#astryx-effect/VStack.ts";
import type { Case, Child } from "#parity/cases.ts";
import { hstack, LONG, text, three, vstack, W } from "#parity/shared/cases.ts";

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
  {
    id: "vstack-halign-valign",
    width: W,
    node: vstack({ height: 160, hAlign: "center", vAlign: "end" }, ...three()),
  },
  {
    // The aliases: `align` for `hAlign`, `justify` for `vAlign`.
    id: "vstack-align-justify",
    width: W,
    node: vstack({ height: 160, align: "end", justify: "center" }, ...three()),
  },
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
