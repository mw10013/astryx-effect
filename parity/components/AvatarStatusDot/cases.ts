import type { AvatarStatusDotVariant } from "@astryxdesign/core/Avatar";

import type { Case } from "#parity/cases.ts";
import { W } from "#parity/shared/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly AvatarStatusDot: {
      readonly props: {
        readonly size: 36 | 48 | 96;
        readonly variant: AvatarStatusDotVariant;
        readonly hasIcon: boolean;
      };
      readonly children: readonly [];
    };
  }
}

const variants = ["neutral", "success", "error"] as const;
export const cases: readonly Case[] = ([36, 48, 96] as const).flatMap((size) =>
  variants.flatMap((variant) =>
    [false, true].map((hasIcon): Case => ({
      id: `avatar-status-dot-${variant}-${String(size)}${hasIcon ? "-icon" : ""}`,
      width: W,
      node: {
        component: "AvatarStatusDot",
        props: { size, variant, hasIcon },
        children: [],
      },
    })),
  ),
);
