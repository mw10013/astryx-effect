import type { Case, Node, NodeOf } from "#parity/cases.ts";
import { LONG_TOOLTIP, vstack } from "#parity/shared/cases.ts";

/**
 * A tooltip around a button, which the case opens with keyboard focus on the
 * button. `side` and `align` are the kit's, where Astryx takes `placement`
 * `above`, `below`, `start` or `end` and `alignment`. `disabled` is the
 * kit's, Astryx's `isEnabled: false`.
 */
interface TooltipProps {
  readonly content: string;
  readonly side?: "top" | "bottom" | "inline-start" | "inline-end" | undefined;
  readonly align?: "start" | "center" | "end" | undefined;
  readonly disabled?: boolean | undefined;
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
 * Room above and below for the tooltip, off the page's edges. Centered or at the
 * end, the button is too.
 */
const tooltip = (props: Partial<TooltipProps> = {}): Node =>
  vstack(
    {
      padding: 10,
      hAlign:
        props.align === "center" || props.align === "end"
          ? props.align
          : "start",
    },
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

const focusCases: readonly Case[] = (
  [
    ["tooltip-top", tooltip()],
    ["tooltip-bottom", tooltip({ side: "bottom" })],
    ["tooltip-center", tooltip({ align: "center" })],
    ["tooltip-end", tooltip({ align: "end" })],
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

export const cases: readonly Case[] = [
  ...focusCases,
  {
    // Disabled, focus on the trigger shows no tooltip.
    id: "tooltip-disabled",
    width: 400,
    node: tooltip({ disabled: true }),
    state: { pseudo: "focus-visible", target: "Trash" },
  },
  {
    // The pointer rests on the button, which opens the tooltip after its
    // delay.
    id: "tooltip-hover",
    width: 400,
    node: tooltip(),
    state: { pointer: { x: 70, y: 56 }, opensPopover: true },
  },
];
