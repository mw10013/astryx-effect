import type { CarouselLookProps } from "#astryx-effect/Carousel.ts";
import type { Case, Node } from "#parity/cases.ts";

type Props = Pick<
  CarouselLookProps<never>,
  "gap" | "padding" | "hasButtons" | "hasEdgeFade" | "hasLoop" | "hasSnap"
>;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Carousel: {
      readonly props: Props;
      readonly children: readonly Node[];
    };
  }
}

const carousel = (props: Props, count = 3): Node => ({
  component: "Carousel",
  props,
  children: ["Starter", "Team", "Business"].slice(0, count).map((label) => ({
    component: "Card",
    props: { width: 155, padding: 3 },
    children: [label],
  })),
});

export const cases: readonly Case[] = [
  { id: "carousel-overflow", width: 340, node: carousel({}) },
  { id: "carousel-fits", width: 340, node: carousel({}, 2) },
  {
    id: "carousel-without-buttons",
    width: 340,
    node: carousel({ hasButtons: false, gap: 2, padding: 2 }),
  },
  {
    id: "carousel-loop-without-fade",
    width: 340,
    node: carousel({ hasLoop: true, hasEdgeFade: false, padding: 2 }),
  },
];
