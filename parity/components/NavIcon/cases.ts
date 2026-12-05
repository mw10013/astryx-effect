import { House, type IconNode, Sparkles } from "lucide";

import type { NavIconProps } from "#astryx-effect/NavIcon.ts";
import type { Case, Node } from "#parity/cases.ts";
import { hstack, text, W } from "#parity/shared/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly NavIcon: {
      /** A Lucide icon, which each host draws as its Icon at `sm`. */
      readonly props: Omit<NavIconProps<never>, "icon" | "xstyle"> & {
        readonly icon: IconNode;
      };
      readonly children: readonly [];
    };
  }
}

const navIcon = (icon: IconNode): Node => ({
  component: "NavIcon",
  props: { icon },
  children: [],
});

export const cases: readonly Case[] = [
  { id: "nav-icon", width: W, node: navIcon(Sparkles) },
  {
    id: "nav-icon-heading",
    width: W,
    node: hstack(
      { gap: 2, vAlign: "center" },
      navIcon(House),
      text("My App", { weight: "semibold" }),
    ),
  },
];
