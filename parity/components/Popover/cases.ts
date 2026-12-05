import type { PopoverLookProps } from "#astryx-effect/Popover.ts";
import type { Case, CaseState, Node, NodeOf } from "#parity/cases.ts";
import { LONG_TOOLTIP, vstack, W } from "#parity/shared/cases.ts";

/**
 * A popover around a button, which the case opens with Enter on the focused
 * button. Its content is text.
 */
export type PopoverProps = Omit<
  PopoverLookProps<never>,
  "content" | "xstyle"
> & {
  readonly content: string;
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
    expectedDiff: {
      reason:
        "Linux's Chromium anti-aliases one pixel of the popup's rounded corner two levels of 255 apart; macOS's draws both the same",
      maxPixels: 1,
      platforms: ["linux"],
    },
  },
  {
    id: "popover-padding-6",
    width: W,
    node: popover({ padding: 6 }),
    state: OPEN_POPOVER,
    expectedDiff: {
      reason:
        "Linux's Chromium anti-aliases one pixel of the popup's rounded corner two levels of 255 apart; macOS's draws both the same",
      maxPixels: 1,
      platforms: ["linux"],
    },
  },
  {
    id: "popover-long",
    width: W,
    node: popover({ content: LONG_TOOLTIP, width: 280 }),
    state: OPEN_POPOVER,
  },
];
