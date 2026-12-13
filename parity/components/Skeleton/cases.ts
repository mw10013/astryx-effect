import type {
  SkeletonProps as PortSkeletonProps,
  SkeletonRadius,
} from "#astryx-effect/Skeleton.ts";
import type { Case, Node } from "#parity/cases.ts";
import { W } from "#parity/shared/cases.ts";

type SkeletonProps = Omit<PortSkeletonProps, "xstyle">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Skeleton: {
      readonly props: SkeletonProps;
      readonly children: readonly [];
    };
  }
}

const skeleton = (props: SkeletonProps): Node => ({
  component: "Skeleton",
  props,
  children: [],
});
const SKELETON_RADII = [
  "none",
  0,
  1,
  2,
  3,
  4,
  "rounded",
] as const satisfies readonly SkeletonRadius[];

// The pulse waits a second before it starts, so the screenshot draws the
// skeleton at its resting opacity.
export const cases: readonly Case[] = [
  ...SKELETON_RADII.map((radius) => ({
    id: `skeleton-radius-${String(radius)}`,
    width: W,
    node: skeleton({ width: 120, height: 48, radius }),
  })),
  {
    id: "skeleton-size-number",
    width: W,
    node: skeleton({ width: 200, height: 20 }),
  },
  {
    id: "skeleton-size-string",
    width: W,
    node: skeleton({ width: "50%", height: "3rem" }),
  },
];
