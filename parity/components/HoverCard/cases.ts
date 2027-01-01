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
  readonly customSurface?: boolean | undefined;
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

const hoverCardNode = (props: Partial<HoverCardProps> = {}): Node => ({
  component: "HoverCard",
  props: {
    trigger: TRIGGER,
    content: "Saved by Ada Lovelace",
    ...props,
  },
  children: [],
});

/** Room on every side of the trigger for the card, off the page's edges. */
const hoverCard = (props: Partial<HoverCardProps> = {}): Node =>
  vstack(
    { height: 200, vAlign: "center", hAlign: "center", padding: 2 },
    hoverCardNode(props),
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
  },
  {
    id: "hover-card-custom-surface",
    width: W,
    node: hoverCard(open({ customSurface: true })),
    state: OPEN,
  },
  {
    id: "hover-card-below-start",
    width: W,
    node: hoverCard(open({ side: "bottom", align: "start" })),
    state: OPEN,
  },
  {
    id: "hover-card-end",
    width: 480,
    node: hoverCard(open({ side: "inline-end" })),
    state: OPEN,
  },
  {
    id: "hover-card-start",
    width: 480,
    node: hoverCard(open({ side: "inline-start" })),
    state: OPEN,
    expectedDiff: {
      reason:
        "Astryx keeps the card on its side, narrowed to the room there; the kit keeps its width and opens on the other side when less than 16px would be left to the page's edge. With Linux's fonts the card fits on one line, and its width, rounded up to an even pixel, leaves just under that",
      differences: {
        darwin: [
          'hover-card "Saved by Ada": only Astryx draws it',
          'hover-card "Saved by Ada Lovelace": only the port draws it',
        ],
        linux: [
          'hover-card "Saved by Ada Lovelace": only Astryx draws it',
          'hover-card "Saved by Ada Lovelace": only the port draws it',
          'text "Saved by Ada Lovelace": place',
        ],
      },
    },
  },
  ...(["center", "end"] as const).map((align): Case => ({
    id: `hover-card-below-${align}`,
    width: W,
    node: hoverCard(open({ side: "bottom", align })),
    state: OPEN,
  })),
  {
    // Room above the trigger within Astryx's 16px gutter from the viewport's
    // top: it flips the card below.
    id: "hover-card-above-flip",
    width: W,
    node: vstack(
      { minHeight: 200, hAlign: "center", padding: 2 },
      vstack({ height: 34 }),
      hoverCardNode(open({})),
    ),
    state: OPEN,
  },
  {
    // A real pointer on the trigger, which opens the card after its delay.
    id: "hover-card-hover-open",
    width: W,
    node: hoverCard(),
    state: { pointer: { x: W / 2, y: 100 }, opensPopover: true },
  },
];
