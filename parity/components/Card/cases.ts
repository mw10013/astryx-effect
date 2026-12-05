import type {
  CardElevation,
  CardVariant,
  CardProps as PortCardProps,
} from "#astryx-effect/Card.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { hstack, LONG, text, vstack, W } from "#parity/shared/cases.ts";

// Without `xstyle`, which each host compiles on its own.
type CardProps = Omit<PortCardProps, "xstyle">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Card: {
      readonly props: CardProps;
      readonly children: readonly Child[];
    };
  }
}

const card = (props: CardProps, ...children: Child[]): Node => ({
  component: "Card",
  props,
  children,
});
/** A title and a secondary line, which the theme recolors on a tinted card. */
const cardBody = () =>
  vstack(
    { gap: 1 },
    text("Card title", { type: "label" }),
    text("Secondary text", { color: "secondary" }),
  );
const CARD_VARIANTS = [
  "default",
  "transparent",
  "muted",
  "blue",
  "cyan",
  "gray",
  "green",
  "orange",
  "pink",
  "purple",
  "red",
  "teal",
  "yellow",
] as const satisfies readonly CardVariant[];
const CARD_ELEVATIONS = [
  "none",
  "low",
  "med",
  "high",
] as const satisfies readonly CardElevation[];

export const cases: readonly Case[] = [
  ...CARD_VARIANTS.map((variant) => ({
    id: `card-variant-${variant}`,
    width: W,
    node: card({ variant }, cardBody()),
  })),
  // Padded, so the shadow falls inside the screenshot.
  ...CARD_ELEVATIONS.map((elevation) => ({
    id: `card-elevation-${elevation}`,
    width: W,
    node: vstack({ padding: 6 }, card({ elevation }, cardBody())),
  })),
  ...([0, 2, 6] as const).map((padding) => ({
    id: `card-padding-${String(padding)}`,
    width: W,
    node: card({ padding }, cardBody()),
  })),
  {
    id: "card-padding-muted",
    width: W,
    node: card({ padding: 6, variant: "muted" }, cardBody()),
  },
  {
    // Set against the end, so the inline-end padding places it.
    id: "card-text-end",
    width: W,
    node: card({}, text("End", { justify: "end", display: "block" })),
  },
  {
    // `minWidth: 0` lets the card shrink in a row below its nowrap text.
    id: "card-in-row",
    width: W,
    node: hstack({ gap: 2 }, card({}, text(LONG, { maxLines: 1 }))),
  },
  {
    id: "card-sizes",
    width: W,
    node: card({ width: 200, minHeight: 120, maxWidth: "50%" }, cardBody()),
  },
  {
    // A fixed height scrolls; the text after the card shows any overflow.
    id: "card-fixed-height",
    width: W,
    node: vstack(
      { gap: 2 },
      card({ height: 72 }, cardBody(), text("Third line"), text("Fourth")),
      text("After the card"),
    ),
  },
];
