import type { CardElevation, CardVariant } from "#astryx-effect/Card.ts";
import type { ClickableCardLookProps } from "#astryx-effect/ClickableCard.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { ringRoom, text, vstack, W } from "#parity/shared/cases.ts";

// Without `xstyle`, which each host compiles on its own.
type ClickableCardProps = Omit<ClickableCardLookProps, "xstyle">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ClickableCard: {
      readonly props: ClickableCardProps;
      readonly children: readonly Child[];
    };
  }
}

const clickableCard = (
  props: Partial<ClickableCardProps> = {},
  ...children: Child[]
): Node => ({
  component: "ClickableCard",
  props: { label: "Open report", ...props },
  children: children.length === 0 ? [cardBody()] : children,
});
const cardBody = () =>
  vstack(
    { gap: 1 },
    text("Weekly report", { type: "label" }),
    text("128 images added", { color: "secondary" }),
  );
/** A real pointer over the card's middle, so its own `:hover` paints. */
const HOVER = { pointer: { x: 100, y: 30 } } as const;
const FOCUS = { pseudo: "focus-visible", target: "Open report" } as const;

export const cases: readonly Case[] = [
  { id: "clickable-card", width: W, node: clickableCard() },
  ...(
    [
      "muted",
      "blue",
      "transparent",
      "cyan",
      "gray",
      "green",
      "orange",
      "pink",
      "purple",
      "red",
      "teal",
      "yellow",
    ] as const satisfies readonly CardVariant[]
  ).map((variant) => ({
    id: `clickable-card-variant-${variant}`,
    width: W,
    node: clickableCard({ variant }),
  })),
  ...(
    ["none", "low", "med", "high"] as const satisfies readonly CardElevation[]
  ).map((elevation) => ({
    id: `clickable-card-elevation-${elevation}`,
    width: W,
    node: vstack({ padding: 6 }, clickableCard({ elevation })),
  })),
  ...([0, 2, 6] as const).map((padding) => ({
    id: `clickable-card-padding-${String(padding)}`,
    width: W,
    node: clickableCard({ padding }),
  })),
  {
    id: "clickable-card-sizes",
    width: W,
    node: clickableCard({ width: 200, height: 96, maxWidth: "50%" }),
  },
  { id: "clickable-card-href", width: W, node: clickableCard({ href: "#" }) },
  {
    id: "clickable-card-href-target-blank",
    width: W,
    node: clickableCard({ href: "#", target: "_blank" }),
  },
  {
    id: "clickable-card-disabled",
    width: W,
    node: clickableCard({ isDisabled: true }),
  },
  {
    id: "clickable-card-href-disabled",
    width: W,
    node: clickableCard({ href: "#", isDisabled: true }),
  },
  { id: "clickable-card-hover", width: W, node: clickableCard(), state: HOVER },
  {
    id: "clickable-card-hover-muted",
    width: W,
    node: clickableCard({ variant: "muted" }),
    state: HOVER,
  },
  {
    id: "clickable-card-hover-disabled",
    width: W,
    node: clickableCard({ isDisabled: true }),
    state: HOVER,
  },
  {
    id: "clickable-card-focus",
    width: W,
    node: ringRoom(clickableCard()),
    state: FOCUS,
  },
  {
    id: "clickable-card-href-focus",
    width: W,
    node: ringRoom(clickableCard({ href: "#" })),
    state: FOCUS,
  },
  {
    // A nested button rings itself, not the card.
    id: "clickable-card-nested-focus",
    width: W,
    node: ringRoom(
      clickableCard({}, cardBody(), {
        component: "Button",
        props: { label: "Share" },
        children: [],
      }),
    ),
    state: { pseudo: "focus-visible", target: "Share" },
  },
];
