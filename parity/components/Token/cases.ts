import { Star as StarSvg } from "lucide-static";

import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type {
  TokenLookProps as PortTokenLookProps,
  TokenColor,
  TokenSize,
} from "#astryx-effect/Token.ts";
import type { Case, Node } from "#parity/cases.ts";
import { LONG, STATES, W } from "#parity/shared/cases.ts";

const Star = svg(StarSvg);

// A Lucide icon each host draws as its Icon at `xsm`, text end content, and
// flags for the two actions in place of their handlers.
type TokenProps = Omit<
  PortTokenLookProps<never>,
  "xstyle" | "icon" | "endContent"
> & {
  readonly icon?: Glyph | undefined;
  readonly endContent?: string | undefined;
  readonly isPressable?: boolean | undefined;
  readonly isRemovable?: boolean | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Token: {
      readonly props: TokenProps;
      readonly children: readonly [];
    };
  }
}

const token = (props: Partial<TokenProps> = {}): Node => ({
  component: "Token",
  props: { label: "Design", ...props },
  children: [],
});
const TOKEN_COLORS = [
  "default",
  "red",
  "orange",
  "yellow",
  "green",
  "teal",
  "cyan",
  "blue",
  "purple",
  "pink",
  "gray",
] as const satisfies readonly TokenColor[];
const TOKEN_SIZES = ["sm", "md", "lg"] as const satisfies readonly TokenSize[];

export const cases: readonly Case[] = [
  { id: "token-link", width: W, node: token({ href: "/design" }) },
  ...TOKEN_COLORS.map((color) => ({
    id: `token-color-${color}`,
    width: W,
    node: token({ color }),
  })),
  ...TOKEN_SIZES.map((size) => ({
    id: `token-size-${size}`,
    width: W,
    node: token({ size, isRemovable: true }),
  })),
  { id: "token-icon", width: W, node: token({ icon: Star, color: "blue" }) },
  { id: "token-remove", width: W, node: token({ isRemovable: true }) },
  {
    id: "token-end-content",
    width: W,
    node: token({ endContent: "12", isRemovable: true }),
  },
  {
    id: "token-label-hidden",
    width: W,
    node: token({ icon: Star, isLabelHidden: true }),
  },
  { id: "token-disabled", width: W, node: token({ isDisabled: true }) },
  {
    id: "token-disabled-remove",
    width: W,
    node: token({ isDisabled: true, isRemovable: true }),
  },
  {
    id: "token-disabled-pressable",
    width: W,
    node: token({ isDisabled: true, isPressable: true, isRemovable: true }),
  },
  {
    id: "token-long",
    width: W,
    node: token({ label: LONG, isRemovable: true }),
  },
  {
    id: "token-pressable",
    width: W,
    node: token({ isPressable: true, color: "blue" }),
  },
  ...STATES.map((pseudo) => ({
    id: `token-pressable-${pseudo}`,
    width: W,
    node: token({ isPressable: true }),
    state: { pseudo, target: "Design" },
  })),
  ...STATES.map((pseudo) => ({
    id: `token-remove-${pseudo}`,
    width: W,
    node: token({ isRemovable: true }),
    state: { pseudo, target: "Remove Design" },
  })),
];
