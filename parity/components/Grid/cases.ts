import type {
  GridAlignment,
  GridProps as PortGridProps,
} from "#astryx-effect/Grid.ts";
import type { GridSpanProps as PortGridSpanProps } from "#astryx-effect/GridSpan.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { tall, text, W } from "#parity/shared/cases.ts";

// Without `xstyle`, which each host compiles on its own.
type GridProps = Omit<PortGridProps, "xstyle">;
type GridSpanProps = Omit<PortGridSpanProps, "xstyle">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Grid: {
      readonly props: GridProps;
      readonly children: readonly Child[];
    };
    readonly GridSpan: {
      readonly props: GridSpanProps;
      readonly children: readonly Child[];
    };
  }
}

const grid = (props: GridProps, ...children: Child[]): Node => ({
  component: "Grid",
  props,
  children,
});
const span = (props: GridSpanProps, ...children: Child[]): Node => ({
  component: "GridSpan",
  props,
  children,
});
/** A bordered item, so each track's edges show. */
const item = (label: string): Node => ({
  component: "Card",
  props: { padding: 2 },
  children: [text(label)],
});
const items = (count: number) =>
  Array.from({ length: count }, (_, index) => item(String(index + 1)));

const ALIGNMENTS = [
  "start",
  "center",
  "end",
  "stretch",
] as const satisfies readonly GridAlignment[];

const WIDE = 640;

export const cases: readonly Case[] = [
  {
    id: "grid-default",
    width: W,
    node: grid({ gap: 2 }, ...items(2)),
  },
  {
    id: "grid-columns-3",
    width: W,
    node: grid({ columns: 3, gap: 2 }, ...items(5)),
  },
  {
    id: "grid-columns-min-width-fill",
    width: WIDE,
    node: grid({ columns: { minWidth: 120 }, gap: 4 }, ...items(3)),
  },
  {
    id: "grid-columns-min-width-fit",
    width: WIDE,
    node: grid(
      { columns: { minWidth: 120, repeat: "fit" }, gap: 4 },
      ...items(3),
    ),
  },
  {
    id: "grid-columns-max",
    width: WIDE,
    node: grid(
      { columns: { minWidth: 100, max: 2, repeat: "fit" }, gap: 4 },
      ...items(3),
    ),
  },
  {
    id: "grid-columns-max-no-gap",
    width: WIDE,
    node: grid({ columns: { minWidth: 100, max: 3 } }, ...items(4)),
  },
  {
    id: "grid-row-column-gap",
    width: W,
    node: grid({ columns: 2, gap: 1, rowGap: 6, columnGap: 3 }, ...items(4)),
  },
  {
    id: "grid-row-height",
    width: W,
    node: grid({ columns: 2, gap: 2, rowHeight: 72 }, ...items(4)),
  },
  ...ALIGNMENTS.map((align) => ({
    id: `grid-align-${align}`,
    width: W,
    node: grid({ columns: 3, gap: 2, align }, ...tall()),
  })),
  ...ALIGNMENTS.map((justify) => ({
    id: `grid-justify-${justify}`,
    width: W,
    node: grid({ columns: 2, gap: 2, justify }, ...items(2)),
  })),
  {
    // Taller than its rows, so the extra height shows below them.
    id: "grid-height",
    width: W,
    node: grid({ columns: 2, gap: 2, height: 160 }, ...items(2)),
  },
  {
    id: "grid-sizes",
    width: W,
    node: grid(
      { columns: 2, gap: 2, width: "75%", maxWidth: 200, minHeight: 120 },
      ...items(2),
    ),
  },
  {
    id: "grid-span-columns",
    width: W,
    node: grid(
      { columns: 3, gap: 2 },
      span({ columns: 2 }, item("Two columns")),
      item("3"),
      span({ columns: "full" }, item("Full row")),
    ),
  },
  {
    id: "grid-span-rows",
    width: W,
    node: grid(
      { columns: 2, gap: 2 },
      span({ rows: 2 }, item("Two rows")),
      item("2"),
      item("3"),
    ),
  },
];
