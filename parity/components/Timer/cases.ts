import type { TimerProps } from "#astryx-effect/Timer.ts";
import type { Case } from "#parity/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Timer: {
      readonly props: Pick<
        TimerProps,
        "format" | "type" | "color" | "weight" | "size"
      >;
      readonly children: readonly [];
    };
  }
}

export const cases: readonly Case[] = [
  {
    id: "timer-elapsed",
    width: 180,
    node: { component: "Timer", props: {}, children: [] },
  },
  {
    id: "timer-clock",
    width: 180,
    node: {
      component: "Timer",
      props: { format: "clock", type: "label", weight: "semibold" },
      children: [],
    },
  },
];
