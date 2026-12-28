import type { Case, Node, NodeOf } from "#parity/cases.ts";
import {
  LONG_TOOLTIP,
  vstack,
  WHOLE_PIXEL_POPUP,
} from "#parity/shared/cases.ts";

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
  readonly maxWidth?: number | string | undefined;
  readonly hasHoverIndication?: boolean | undefined;
  /** Bare text as the trigger, in place of `button`. */
  readonly text?: string | undefined;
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
    tooltipNode(props),
  );

const tooltipNode = (props: Partial<TooltipProps> = {}): Node => ({
  component: "Tooltip",
  props: {
    content: "Move to Trash",
    button: { label: "Trash", variant: "secondary" },
    align: "start",
    ...props,
  },
  children: [],
});

const focusCases: readonly Case[] = (
  [
    ["tooltip-top", tooltip()],
    ["tooltip-bottom", tooltip({ side: "bottom" })],
    ["tooltip-center", tooltip({ align: "center" })],
    ["tooltip-end", tooltip({ align: "end" })],
    // Room above within Astryx's 16px gutter from the viewport's top: it
    // flips below.
    ["tooltip-flip", vstack({ padding: 6, hAlign: "start" }, tooltipNode())],
    // A tooltip whose width rounds up to an odd pixel, where half of it isn't
    // whole.
    [
      "tooltip-center-odd",
      tooltip({ align: "center", content: "Move to Trashes" }),
    ],
    // Too tall for the room above: it flips below, wrapped at 300px.
    ["tooltip-long", tooltip({ content: LONG_TOOLTIP, align: "center" })],
    ...([160, "24rem"] as const).map(
      (maxWidth) =>
        [
          `tooltip-max-width-${String(maxWidth)}`,
          tooltip({ content: LONG_TOOLTIP, align: "center", maxWidth }),
        ] as const,
    ),
    // Beside the button, where Astryx lands half a pixel off the grid.
    [
      "tooltip-side-start",
      tooltip({ side: "inline-start", align: "center" }),
      WHOLE_PIXEL_POPUP,
    ],
    [
      "tooltip-side-end",
      tooltip({ side: "inline-end", align: "center" }),
      WHOLE_PIXEL_POPUP,
    ],
  ] satisfies readonly (readonly [string, Node, typeof WHOLE_PIXEL_POPUP?])[]
).map(([id, node, expectedDiff]) => ({
  id,
  width: 400,
  node,
  ...(expectedDiff === undefined ? {} : { expectedDiff }),
  state: {
    pseudo: "focus-visible" as const,
    target: "Trash",
    opensPopover: true,
  },
}));

export const cases: readonly Case[] = [
  ...focusCases,
  {
    // At the end of a button with less than the gutter's room on its left.
    id: "tooltip-end-flip",
    width: 400,
    node: vstack(
      { padding: 10, hAlign: "start" },
      tooltipNode({ align: "end" }),
    ),
    state: {
      pseudo: "focus-visible",
      target: "Trash",
      opensPopover: true,
    },
    expectedDiff: {
      reason:
        "Out of room at its end alignment, Astryx narrows the tooltip to the room left, wraps its text and flips it below; the kit keeps its width and flips its alignment to the start, above",
    },
  },
  {
    id: "tooltip-hover-indication",
    width: 400,
    node: tooltip({ hasHoverIndication: true, text: "Trash" }),
  },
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
