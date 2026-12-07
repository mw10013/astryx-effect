import type { Case, Node, NodeOf } from "#parity/cases.ts";
import { LONG_TOOLTIP, vstack } from "#parity/shared/cases.ts";

/**
 * A tooltip around a button, which the case opens with keyboard focus on the
 * button. `side` and `align` are the kit's, where Astryx takes `placement`
 * `above` or `below` and `alignment`.
 */
interface TooltipProps {
  readonly content: string;
  readonly side?: "top" | "bottom" | undefined;
  readonly align?: "start" | "center" | undefined;
  readonly button: NodeOf<"Button">["props"];
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Tooltip: {
      readonly props: TooltipProps;
      readonly children: readonly [];
    };
  }
}

/**
 * Room above and below for the tooltip, off the page's edges. Centered, the
 * button is centered too.
 */
const tooltip = (props: Partial<TooltipProps> = {}): Node =>
  vstack(
    { padding: 10, hAlign: props.align === "center" ? "center" : "start" },
    {
      component: "Tooltip",
      props: {
        content: "Move to Trash",
        button: { label: "Trash", variant: "secondary" },
        align: "start",
        ...props,
      },
      children: [],
    },
  );

export const cases: readonly Case[] = (
  [
    ["tooltip-top", tooltip()],
    ["tooltip-bottom", tooltip({ side: "bottom" })],
    ["tooltip-center", tooltip({ align: "center" })],
    // A tooltip whose width rounds up to an odd pixel, where half of it isn't
    // whole.
    [
      "tooltip-center-odd",
      tooltip({ align: "center", content: "Move to Trashes" }),
    ],
    // Too tall for the room above: it flips below, wrapped at 300px.
    ["tooltip-long", tooltip({ content: LONG_TOOLTIP, align: "center" })],
  ] as const
).map(([id, node]) => ({
  id,
  width: 400,
  node,
  state: {
    pseudo: "focus-visible" as const,
    target: "Trash",
    opensPopover: true,
  },
}));
