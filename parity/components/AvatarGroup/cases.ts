import type { AvatarShape, AvatarSize } from "#astryx-effect/Avatar.ts";
import type { AvatarGroupProps as PortAvatarGroupProps } from "#astryx-effect/AvatarGroup.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, STATES, W } from "#parity/shared/cases.ts";

/** One avatar: a `name` draws its initials, and none draws the person icon. */
interface Member {
  readonly name?: string | undefined;
  readonly size?: AvatarSize | undefined;
  readonly shape?: AvatarShape | undefined;
}

interface Overflow {
  readonly count: number;
  readonly content?: string | undefined;
  readonly isButton?: boolean | undefined;
}

type AvatarGroupProps = Omit<PortAvatarGroupProps, "xstyle"> & {
  readonly members?: readonly Member[] | undefined;
  readonly overflow?: Overflow | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly AvatarGroup: {
      readonly props: AvatarGroupProps;
      readonly children: readonly [];
    };
  }
}

export const PEOPLE: readonly Member[] = [
  { name: "Priya Shah" },
  { name: "Marcus Chen" },
  { name: "Sofia Alvarez" },
];

const group = (props: AvatarGroupProps): Node =>
  ringRoom({ component: "AvatarGroup", props, children: [] });

const SIZES = [
  "xsm",
  "sm",
  "md",
  "lg",
  40,
] as const satisfies readonly AvatarSize[];
const SHAPES = [
  "circle",
  "rounded",
  "square",
] as const satisfies readonly AvatarShape[];

export const cases: readonly Case[] = [
  ...SIZES.map((size) => ({
    id: `avatar-group-size-${String(size)}`,
    width: W,
    node: group({ size, overflow: { count: 5 } }),
  })),
  ...SHAPES.map((shape) => ({
    id: `avatar-group-shape-${shape}`,
    width: W,
    node: group({ shape, overflow: { count: 5 } }),
  })),
  {
    id: "avatar-group-over-members",
    width: W,
    node: group({
      members: [
        { name: "Priya Shah", size: "lg", shape: "square" },
        { size: "sm" },
      ],
    }),
  },
  {
    id: "avatar-group-overflow-only",
    width: W,
    node: group({ members: [], overflow: { count: 3 } }),
  },
  {
    id: "avatar-group-overflow-long",
    width: W,
    node: group({ overflow: { count: 4912 } }),
  },
  {
    id: "avatar-group-overflow-negative",
    width: W,
    node: group({ overflow: { count: -3 } }),
  },
  {
    id: "avatar-group-overflow-content",
    width: W,
    node: group({ overflow: { count: 5, content: "Add" } }),
  },
  {
    id: "avatar-group-overflow-button",
    width: W,
    node: group({ overflow: { count: 5, isButton: true } }),
  },
  ...STATES.map((pseudo) => ({
    id: `avatar-group-overflow-${pseudo}`,
    width: W,
    node: group({ overflow: { count: 5, isButton: true } }),
    state: { pseudo, target: "5 more" },
  })),
];
