import { Star as StarSvg } from "lucide-static";

import type {
  BadgeVariant,
  BadgeProps as PortBadgeProps,
} from "#astryx-effect/Badge.ts";
import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type { Case, Node } from "#parity/cases.ts";
import { hstack, LONG, text, W } from "#parity/shared/cases.ts";

const Star = svg(StarSvg);

// A text or number label, and a Lucide icon, which each host draws as its
// Icon at `sm`.
type BadgeProps = Omit<PortBadgeProps<never>, "xstyle" | "label" | "icon"> & {
  readonly label: string | number;
  readonly icon?: Glyph | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Badge: {
      readonly props: BadgeProps;
      readonly children: readonly [];
    };
  }
}

const badge = (props: BadgeProps): Node => ({
  component: "Badge",
  props,
  children: [],
});
const BADGE_VARIANTS = [
  "neutral",
  "info",
  "success",
  "warning",
  "error",
  "blue",
  "cyan",
  "green",
  "orange",
  "pink",
  "purple",
  "red",
  "teal",
  "yellow",
] as const satisfies readonly BadgeVariant[];

export const cases: readonly Case[] = [
  ...BADGE_VARIANTS.map((variant) => ({
    id: `badge-${variant}`,
    width: W,
    node: badge({ variant, label: "Active" }),
  })),
  { id: "badge-count", width: W, node: badge({ label: 3 }) },
  {
    id: "badge-icon",
    width: W,
    node: badge({ variant: "purple", label: "Featured", icon: Star }),
  },
  {
    id: "badge-long",
    width: W,
    node: badge({ variant: "info", label: LONG }),
  },
  {
    id: "badge-rtl-label",
    width: W,
    node: badge({ variant: "success", label: "פעיל" }),
  },
  {
    id: "badge-in-row",
    width: W,
    node: hstack(
      { gap: 2, vAlign: "center" },
      text("Order #1042"),
      badge({ variant: "warning", label: "Unfulfilled" }),
    ),
  },
];
