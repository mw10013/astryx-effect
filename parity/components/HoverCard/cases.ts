import type { Case, CaseState, Node } from "#parity/cases.ts";
import { vstack, W } from "#parity/shared/cases.ts";

/**
 * A hover card around a text trigger. Astryx's text trigger is a `<span>`
 * with no role, which the script cannot focus by name, so a case that opens
 * the card draws Astryx's trigger as a link, with the focus ring and the
 * text's color the port's link takes, and opens it with keyboard focus on
 * it. The closed cases draw Astryx's own `<span>`, so they compare the
 * port's link against it. `side` and `align` are the kit's, where Astryx
 * takes `placement` and `alignment`.
 */
export interface HoverCardProps {
  readonly trigger: string;
  readonly content: string;
  readonly side?: "top" | "bottom" | "inline-start" | "inline-end" | undefined;
  readonly align?: "start" | "center" | "end" | undefined;
  readonly hasHoverIndication?: boolean | undefined;
  /** Draws Astryx's trigger as a link, so the case can focus it. */
  readonly isLink?: boolean | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly HoverCard: {
      readonly props: HoverCardProps;
      readonly children: readonly [];
    };
  }
}

const TRIGGER = "Edited 3 days ago";

/**
 * Room on every side of the trigger for the card, off the page's edges. A
 * card placed against the trigger's start edge needs that edge on a whole
 * pixel, where the centered trigger's is not: Astryx's card and the kit's
 * sit at the same fractional x there, and their text rasterizes apart.
 */
const hoverCard = (
  props: Partial<HoverCardProps> = {},
  hAlign: "start" | "center" = "center",
): Node =>
  vstack(
    { height: 200, vAlign: "center", hAlign, padding: 2 },
    {
      component: "HoverCard",
      props: {
        trigger: TRIGGER,
        content: "Saved by Ada Lovelace",
        ...props,
      },
      children: [],
    },
  );

const OPEN = {
  pseudo: "focus-visible",
  target: TRIGGER,
  opensPopover: true,
} as const satisfies CaseState;

const open = (props: Partial<HoverCardProps>): Partial<HoverCardProps> => ({
  isLink: true,
  hasHoverIndication: false,
  ...props,
});

export const cases: readonly Case[] = [
  { id: "hover-card-indication", width: W, node: hoverCard() },
  {
    id: "hover-card-no-indication",
    width: W,
    node: hoverCard({ hasHoverIndication: false }),
  },
  {
    id: "hover-card-open",
    width: W,
    node: hoverCard(open({})),
    state: OPEN,
    expectedDiff: {
      reason:
        "Astryx's fixed card centers at a fractional x (90.83), the kit's at a whole pixel (91); macOS's Chromium paints the fixed card at a whole pixel and draws both the same, Linux's paints it where it is, and its text rasterizes apart",
      maxPixels: 323,
      platforms: ["linux"],
    },
  },
  {
    id: "hover-card-below-start",
    width: W,
    node: hoverCard(open({ side: "bottom", align: "start" }), "start"),
    state: OPEN,
  },
  {
    id: "hover-card-end",
    width: 480,
    node: hoverCard(open({ side: "inline-end" }), "start"),
    state: OPEN,
    expectedDiff: {
      reason:
        "Both place the card at the trigger's end edge, the same fractional x (156.09); macOS's Chromium paints Astryx's fixed card at a whole pixel, so its text rasterizes apart from the kit's, and Linux's paints both where they are and draws them the same",
      maxPixels: 996,
      platforms: ["darwin"],
    },
  },
];
