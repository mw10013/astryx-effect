import type {
  ContainerRevealOptions,
  RevealedContentOptions,
} from "#astryx-effect/containerReveal.ts";
import type { Case, Node } from "#parity/cases.ts";
import { W } from "#parity/shared/cases.ts";

interface RevealRow {
  readonly container?: ContainerRevealOptions | undefined;
  readonly content?: RevealedContentOptions | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly RevealRow: {
      readonly props: RevealRow;
      readonly children: readonly [];
    };
  }
}

const row = (props: RevealRow): Node => ({
  component: "RevealRow",
  props,
  children: [],
});

const CONTENTS = {
  plain: {},
  preserved: { isLayoutPreserved: true },
  inverted: { isRevealInverted: true },
} as const satisfies Readonly<Record<string, RevealedContentOptions>>;

const FORCED = ["active", "inactive"] as const;
const VISIBILITIES = ["shown", "hidden"] as const;

const ON_ROW = { pointer: { x: 12, y: 12 } };

export const cases: readonly Case[] = Object.entries(CONTENTS).flatMap(
  ([name, content]): readonly Case[] => [
    { id: `reveal-${name}`, width: W, node: row({ content }) },
    {
      id: `reveal-${name}-hover`,
      width: W,
      node: row({ content }),
      state: ON_ROW,
    },
    {
      id: `reveal-${name}-focus`,
      width: W,
      node: row({ content }),
      state: { pseudo: "focus-visible", target: "Edit" },
    },
    ...FORCED.flatMap((forceState): readonly Case[] => [
      {
        id: `reveal-${name}-${forceState}`,
        width: W,
        node: row({ content, container: { forceState } }),
      },
      {
        id: `reveal-${name}-${forceState}-hover`,
        width: W,
        node: row({ content, container: { forceState } }),
        state: ON_ROW,
      },
    ]),
    ...VISIBILITIES.map((forceVisibility): Case => ({
      id: `reveal-${name}-${forceVisibility}`,
      width: W,
      node: row({ content: { ...content, forceVisibility } }),
    })),
  ],
);
