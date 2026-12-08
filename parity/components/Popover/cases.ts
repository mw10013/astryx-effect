import type { PopoverLookProps } from "#astryx-effect/Popover.ts";
import type { Case, CaseState, Child, Node, NodeOf } from "#parity/cases.ts";
import { hstack, LONG_TOOLTIP, text, vstack, W } from "#parity/shared/cases.ts";

/**
 * A popover around a button, which the case opens with Enter on the focused
 * button. Its content is text or a node, and `placement`, `alignment` and
 * `isModal` are Astryx's, which the port's page passes as the kit's `side`,
 * `align` and `modal`.
 */
export type PopoverProps = Omit<
  PopoverLookProps<never>,
  "content" | "xstyle"
> & {
  readonly content: Child;
  readonly placement?: "above" | "below" | "start" | "end" | undefined;
  readonly alignment?: "start" | "center" | "end" | undefined;
  readonly isModal?: boolean | undefined;
  readonly button: NodeOf<"Button">["props"];
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Popover: {
      readonly props: PopoverProps;
      readonly children: readonly [];
    };
  }
}

/**
 * The trigger on whole pixels, away from the top and start, with room on each
 * side for the popup.
 */
const centered = (props: Partial<PopoverProps>): Node =>
  vstack(
    { padding: 2, hAlign: "start", minHeight: 280 },
    vstack({ height: 100 }),
    hstack({}, hstack({ width: 160 }), {
      component: "Popover",
      props: {
        content: "Saved prompts.",
        label: "Prompt library",
        button: { label: "Prompt library", variant: "ghost" },
        ...props,
      },
      children: [],
    }),
  );

const WHOLE_PIXEL_POPUP = {
  reason:
    "The kit sets a popup's `left` and `top` on whole device pixels; Astryx leaves it at the fraction of a pixel it computes, so the popup's 1px border and text sit up to half a pixel apart",
} as const;

/** Room below the trigger for the popup, off the page's edges. */
const popover = (props: Partial<PopoverProps> = {}): Node =>
  vstack(
    { padding: 2, hAlign: "start", minHeight: 200 },
    {
      component: "Popover",
      props: {
        content: "Saved prompts show here.",
        label: "Prompt library",
        button: { label: "Prompt library", variant: "ghost" },
        ...props,
      },
      children: [],
    },
  );
const OPEN_POPOVER = {
  pseudo: "focus-visible",
  target: "Prompt library",
  opensPopover: true,
  key: "Enter",
} as const satisfies CaseState;

export const cases: readonly Case[] = [
  { id: "popover-closed", width: W, node: popover() },
  { id: "popover-open", width: W, node: popover(), state: OPEN_POPOVER },
  {
    id: "popover-width-240",
    width: W,
    node: popover({ width: 240 }),
    state: OPEN_POPOVER,
  },
  {
    id: "popover-padding-6",
    width: W,
    node: popover({ padding: 6 }),
    state: OPEN_POPOVER,
  },
  {
    id: "popover-long",
    width: W,
    node: popover({ content: LONG_TOOLTIP, width: 280 }),
    state: OPEN_POPOVER,
  },
  ...(["above", "below", "start", "end"] as const).map((placement) => ({
    id: `popover-placement-${placement}`,
    width: 480,
    node: centered({ placement, width: 160 }),
    state: OPEN_POPOVER,
    // At the end, the popup starts at the trigger's end, at a fraction of a
    // pixel from its text's width.
    ...(placement === "end" && { expectedDiff: WHOLE_PIXEL_POPUP }),
  })),
  ...(["center", "end"] as const).map((alignment) => ({
    id: `popover-alignment-${alignment}`,
    width: 480,
    node: centered({ alignment, width: 240 }),
    state: OPEN_POPOVER,
    // Lined up with the trigger's center or end, a fraction of a pixel from
    // its text's width.
    expectedDiff: WHOLE_PIXEL_POPUP,
  })),
  {
    // Room above the trigger within 16px of the viewport's top: Astryx keeps
    // its layers 16px from the viewport's edges, so it flips below.
    id: "popover-placement-above-flip",
    width: W,
    node: vstack(
      { padding: 2, hAlign: "start", minHeight: 200 },
      vstack({ height: 34 }),
      {
        component: "Popover",
        props: {
          content: "Saved prompts show here.",
          label: "Prompt library",
          button: { label: "Prompt library", variant: "ghost" },
          placement: "above",
        },
        children: [],
      },
    ),
    state: OPEN_POPOVER,
  },
  {
    id: "popover-not-modal",
    width: W,
    node: popover({ isModal: false }),
    state: OPEN_POPOVER,
  },
  {
    id: "popover-rich-content",
    width: W,
    node: popover({
      width: 260,
      content: vstack(
        { gap: 2 },
        text("Prompt library", { weight: "bold" }),
        text("Saved prompts show here, newest first."),
      ),
    }),
    state: OPEN_POPOVER,
  },
];
