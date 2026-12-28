import type { OutlineLookProps } from "#astryx-effect/Outline.ts";
import type { Case, Node } from "#parity/cases.ts";
import { LONG, ringRoom, STATES, vstack } from "#parity/shared/cases.ts";

type OutlineProps = Omit<OutlineLookProps, "xstyle">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Outline: {
      readonly props: OutlineProps;
      readonly children: readonly [];
    };
  }
}

const WIDTH = 240;

const outline = (props: Omit<OutlineProps, "items">): Node => ({
  component: "Outline",
  props: {
    items: [1, 2, 3, 4, 5, 6].map((level) => ({
      id: `level-${String(level)}`,
      label: `Level ${String(level)}`,
      level,
    })),
    ...props,
  },
  children: [],
});

export const cases: readonly Case[] = [
  ...(["default", "compact"] as const).map((density) => ({
    id: `outline-${density}`,
    width: WIDTH,
    node: outline({ density, activeId: "level-3" }),
  })),
  {
    id: "outline-long-label",
    width: WIDTH,
    node: vstack(
      {},
      {
        component: "Outline",
        props: {
          items: [
            { id: "long", label: LONG, level: 2 },
            { id: "long-nested", label: LONG, level: 3 },
          ],
          activeId: "long",
        },
        children: [],
      },
    ),
  },
  ...STATES.map((pseudo) => ({
    id: `outline-${pseudo}`,
    width: WIDTH,
    node: ringRoom(outline({ activeId: "level-1" })),
    state: { pseudo, target: "Level 2" },
  })),
];
