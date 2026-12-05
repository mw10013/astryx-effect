import { Check, type IconNode } from "lucide";

import type {
  StatusDotProps as PortStatusDotProps,
  StatusDotVariant,
} from "#astryx-effect/StatusDot.ts";
import type { Case, Node } from "#parity/cases.ts";
import { hstack, text, W } from "#parity/shared/cases.ts";

// A Lucide icon, which each host draws as its Icon at `xsm`.
type StatusDotProps = Omit<PortStatusDotProps<never>, "xstyle" | "icon"> & {
  readonly icon?: IconNode | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly StatusDot: {
      readonly props: StatusDotProps;
      readonly children: readonly [];
    };
  }
}

const statusDot = (props: StatusDotProps): Node => ({
  component: "StatusDot",
  props,
  children: [],
});

const VARIANTS = [
  "success",
  "warning",
  "error",
  "accent",
  "neutral",
] as const satisfies readonly StatusDotVariant[];

export const cases: readonly Case[] = [
  ...VARIANTS.map((variant) => ({
    id: `status-dot-${variant}`,
    width: W,
    node: hstack(
      { gap: 2, vAlign: "center" },
      statusDot({ variant, label: variant }),
      text(variant),
    ),
  })),
  {
    id: "status-dot-pulsing",
    width: W,
    node: statusDot({ variant: "success", label: "Live", isPulsing: true }),
  },
  {
    id: "status-dot-icon",
    width: W,
    node: statusDot({ variant: "accent", label: "Done", icon: Check }),
  },
];
