import type {
  SectionProps as PortSectionProps,
  SectionDivider,
  SectionVariant,
} from "#astryx-effect/Section.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { text, vstack, W } from "#parity/shared/cases.ts";

// Without `xstyle`, which each host compiles on its own.
type SectionProps = Omit<PortSectionProps, "xstyle">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Section: {
      readonly props: SectionProps;
      readonly children: readonly Child[];
    };
  }
}

const section = (props: SectionProps, ...children: Child[]): Node => ({
  component: "Section",
  props,
  children,
});
/** A card around the section, so its reach past the card's padding shows. */
const inCard = (...children: Child[]): Node => ({
  component: "Card",
  props: {},
  children,
});

const VARIANTS = [
  "section",
  "transparent",
  "muted",
] as const satisfies readonly SectionVariant[];
const DIVIDERS = [
  "top",
  "bottom",
  "start",
  "end",
] as const satisfies readonly SectionDivider[];

export const cases: readonly Case[] = [
  ...VARIANTS.map((variant) => ({
    id: `section-variant-${variant}`,
    width: W,
    node: section({ variant }, text(`Variant ${variant}`)),
  })),
  ...([0, 2, 4, 8] as const).map((padding) => ({
    id: `section-padding-${String(padding)}`,
    width: W,
    node: section({ padding, variant: "muted" }, text("Padded")),
  })),
  {
    id: "section-padding-axes",
    width: W,
    node: section(
      { variant: "muted", padding: 2, paddingInline: 8, paddingBlock: 1 },
      text("Inline 8, block 1"),
    ),
  },
  {
    id: "section-padding-edges",
    width: W,
    node: section(
      {
        variant: "muted",
        paddingInlineStart: 10,
        paddingInlineEnd: 0.5,
        paddingBlockStart: 3,
        paddingBlockEnd: 6,
      },
      text("Each edge its own step"),
    ),
  },
  ...DIVIDERS.map((side) => ({
    id: `section-divider-${side}`,
    width: W,
    node: section({ dividers: [side] }, text(`Divider ${side}`)),
  })),
  {
    id: "section-sizes",
    width: W,
    node: section(
      { variant: "muted", width: "80%", maxWidth: 220, minHeight: 120 },
      text("Width 80%, at most 220px, at least 120px tall"),
    ),
  },
  {
    id: "section-height",
    width: W,
    node: section({ variant: "muted", height: 96 }, text("96px tall")),
  },
  {
    id: "section-in-card",
    width: W,
    node: inCard(
      section({ variant: "muted" }, text("First, to the card's edges")),
      text("Card content"),
      section({ variant: "muted", padding: 2 }, text("Last")),
    ),
  },
  {
    id: "section-nested",
    width: W,
    node: section(
      { padding: 6 },
      vstack(
        { gap: 2 },
        text("Outer"),
        section({ variant: "muted", padding: 2 }, text("Inner")),
      ),
    ),
  },
];
