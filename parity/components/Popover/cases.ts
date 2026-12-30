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
    id: "popover-sheet",
    width: W,
    node: popover({ presentation: "sheet" }),
    state: OPEN_POPOVER,
    expectedDiff: {
      reason:
        "Two possible port bugs. Astryx opens the sheet at its tall height, 92% of the screen; the port's sheet is only as tall as its content, so it starts lower. The port also pads the sheet 16px, the sheet's own default, where Astryx pads it 12px, the popover's default, so the text sits 4px further in.",
      differences: [
        'bottom-sheet "Saved prompts show here.": only Astryx draws it',
        'bottom-sheet "Saved prompts show here.": only the port draws it',
        'text "Saved prompts show here.": place',
      ],
    },
  },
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
  ...(["above", "below"] as const).map((placement) => ({
    id: `popover-placement-${placement}`,
    width: 480,
    node: centered({ placement, width: 160 }),
    state: OPEN_POPOVER,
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
