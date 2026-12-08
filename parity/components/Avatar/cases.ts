import type {
  AvatarShape,
  AvatarSize,
  AvatarLookProps as PortAvatarLookProps,
} from "#astryx-effect/Avatar.ts";
import type { Case, Node } from "#parity/cases.ts";
import { hstack, text, W } from "#parity/shared/cases.ts";

// `src` as Astryx takes it, and a status dot each host draws as a plain
// span, in place of a status node.
type AvatarProps = Omit<PortAvatarLookProps<never>, "xstyle" | "status"> & {
  readonly src?: string | undefined;
  readonly hasStatus?: boolean | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Avatar: {
      readonly props: AvatarProps;
      readonly children: readonly [];
    };
  }
}

/** A picture that loads at once: a blue square with a white circle. */
export const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#2563eb"/><circle cx="5" cy="4" r="2.5" fill="#fff"/></svg>',
)}`;
/** A picture that fails to decode. */
export const BROKEN = "data:image/png;base64,AAAA";

/** The status dot both hosts draw. */
export const STATUS_DOT_STYLE = {
  display: "block",
  width: "10px",
  height: "10px",
  borderRadius: "9999px",
  backgroundColor: "#22c55e",
} as const;

const avatar = (props: AvatarProps): Node => ({
  component: "Avatar",
  props,
  children: [],
});
const AVATAR_SIZES = [
  "xsm",
  "sm",
  "md",
  "lg",
  "xl",
  24,
  40,
  64,
] as const satisfies readonly AvatarSize[];
const AVATAR_SHAPES = [
  "circle",
  "rounded",
  "square",
] as const satisfies readonly AvatarShape[];

export const cases: readonly Case[] = [
  ...AVATAR_SIZES.map((size) => ({
    id: `avatar-size-${String(size)}`,
    width: W,
    node: avatar({ name: "Jane Doe", size }),
  })),
  ...AVATAR_SHAPES.map((shape) => ({
    id: `avatar-shape-${shape}`,
    width: W,
    node: avatar({ name: "Jane Doe", size: "lg", shape }),
  })),
  { id: "avatar-one-word", width: W, node: avatar({ name: "Alice" }) },
  { id: "avatar-icon", width: W, node: avatar({ size: "lg" }) },
  {
    id: "avatar-image",
    width: W,
    node: avatar({ name: "Jane Doe", size: "lg", src: PICTURE }),
  },
  {
    // `alt` names the image in place of `name`.
    id: "avatar-image-alt",
    width: W,
    node: avatar({
      name: "Jane Doe",
      alt: "Jane at the beach",
      size: "lg",
      src: PICTURE,
    }),
  },
  {
    id: "avatar-alt-initials",
    width: W,
    node: avatar({ name: "Jane Doe", alt: "Profile of Jane", size: "lg" }),
  },
  {
    id: "avatar-image-rounded",
    width: W,
    node: avatar({ size: "lg", shape: "rounded", src: PICTURE }),
  },
  {
    id: "avatar-fallback-src",
    width: W,
    node: avatar({
      name: "Jane Doe",
      size: "lg",
      src: BROKEN,
      fallbackSrc: PICTURE,
    }),
  },
  {
    id: "avatar-broken",
    width: W,
    node: avatar({
      name: "Jane Doe",
      size: "lg",
      src: BROKEN,
      fallbackSrc: BROKEN,
    }),
  },
  ...AVATAR_SHAPES.map((shape) => ({
    id: `avatar-status-${shape}`,
    width: W,
    node: avatar({ name: "Jane Doe", size: "lg", shape, hasStatus: true }),
  })),
  {
    id: "avatar-in-row",
    width: W,
    node: hstack(
      { gap: 2, vAlign: "center" },
      avatar({ name: "Jane Doe", size: "sm" }),
      text("Jane Doe"),
    ),
  },
];
