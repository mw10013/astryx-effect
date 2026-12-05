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
 * Room above and below for the tooltip, off the page's edges. Aligned to the
 * start, where both sides place it at the button's own edge, a whole pixel
 * in from the box's, so its text rasterizes alike; centered, the button is
 * centered too.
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
    ["tooltip-top", tooltip(), undefined],
    ["tooltip-bottom", tooltip({ side: "bottom" }), undefined],
    [
      "tooltip-center",
      tooltip({ align: "center" }),
      {
        reason:
          "The kit centers the popup by its whole-pixel width, so it sits a tenth of a pixel from Astryx's, and its text rasterizes apart",
        maxPixels: 639,
      },
    ],
    // Too tall for the room above: it flips below, wrapped at 300px.
    [
      "tooltip-long",
      tooltip({ content: LONG_TOOLTIP, align: "center" }),
      undefined,
    ],
  ] as const
).map(([id, node, expectedDiff]) => ({
  id,
  width: 400,
  node,
  state: {
    pseudo: "focus-visible" as const,
    target: "Trash",
    opensPopover: true,
  },
  ...(expectedDiff !== undefined && { expectedDiff }),
}));
