import type { Case, Node } from "#parity/cases.ts";
import { vstack } from "#parity/shared/cases.ts";

type InfoTipSize = "xsm" | "sm" | "md" | "lg";

interface InfoTipProps {
  readonly content: string;
  readonly size: InfoTipSize;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly InfoTip: {
      readonly props: InfoTipProps;
      readonly children: readonly [];
    };
  }
}

const SIZES = ["xsm", "sm", "md", "lg"] as const satisfies InfoTipSize[];

/** Room above for the help, centered so it needs no shift to fit. */
const infoTip = (size: InfoTipSize): Node =>
  vstack(
    { padding: 10, hAlign: "center" },
    {
      component: "InfoTip",
      props: { content: "30-day rolling average.", size },
      children: [],
    },
  );

export const cases: readonly Case[] = [
  ...SIZES.flatMap((size): Case[] => [
    { id: `info-tip-${size}`, width: 300, node: infoTip(size) },
    {
      // Keyboard focus draws the ring and previews the help.
      id: `info-tip-${size}-focus`,
      width: 300,
      node: infoTip(size),
      state: {
        pseudo: "focus-visible",
        target: "More information",
        opensPopover: true,
      },
    },
  ]),
  {
    id: "info-tip-hover",
    width: 300,
    node: infoTip("sm"),
    state: { pseudo: "hover", target: "More information" },
  },
];
