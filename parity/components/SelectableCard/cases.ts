import type { SelectableCardLookProps } from "#astryx-effect/SelectableCard.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { ringRoom, text, vstack, W } from "#parity/shared/cases.ts";

// Without `xstyle`, which each host compiles on its own; Astryx's
// `isSelected` and `isDisabled`, which the port takes as the kit's props.
// `isRequired` is the kit's `required` alone: Astryx's card has none.
// `indicator` is the `renderIndicator` each host passes.
type SelectableCardProps = Omit<
  SelectableCardLookProps<never>,
  "xstyle" | "renderIndicator"
> & {
  readonly indicator?: "radio" | "none" | undefined;
  readonly isSelected: boolean;
  readonly isDisabled?: boolean | undefined;
  readonly isRequired?: boolean | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly SelectableCard: {
      readonly props: SelectableCardProps;
      readonly children: readonly Child[];
    };
  }
}

const selectableCard = (props: Partial<SelectableCardProps> = {}): Node => ({
  component: "SelectableCard",
  props: { label: "Pro plan", isSelected: false, ...props },
  children: [
    vstack(
      { gap: 1 },
      text("Pro plan", { type: "label" }),
      text("Unlimited folders", { color: "secondary" }),
    ),
  ],
});
const SELECTED_VARIANTS = [
  "default",
  "muted",
  "transparent",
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
] as const;
/** A real pointer over the card's middle, so its own `:hover` paints. */
const HOVER = { pointer: { x: 100, y: 30 } } as const;

export const cases: readonly Case[] = [
  { id: "selectable-card", width: W, node: selectableCard() },
  ...SELECTED_VARIANTS.map((variant) => ({
    id: `selectable-card-selected-${variant}`,
    width: W,
    node: selectableCard({ variant, isSelected: true }),
  })),
  {
    id: "selectable-card-variant-muted",
    width: W,
    node: selectableCard({ variant: "muted" }),
  },
  {
    // The ring composes with the shadow.
    id: "selectable-card-selected-elevation-med",
    width: W,
    node: vstack(
      { padding: 6 },
      selectableCard({ isSelected: true, elevation: "med" }),
    ),
  },
  ...(["low", "high"] as const).map((elevation) => ({
    id: `selectable-card-elevation-${elevation}`,
    width: W,
    node: vstack({ padding: 6 }, selectableCard({ elevation })),
  })),
  ...(["transparent", "blue"] as const).map((variant) => ({
    id: `selectable-card-variant-${variant}`,
    width: W,
    node: selectableCard({ variant }),
  })),
  ...([0, 6] as const).map((padding) => ({
    id: `selectable-card-padding-${String(padding)}`,
    width: W,
    node: selectableCard({ padding }),
  })),
  {
    id: "selectable-card-sizes",
    width: W,
    node: selectableCard({ width: 200, height: 96, maxWidth: "50%" }),
  },
  {
    id: "selectable-card-disabled",
    width: W,
    node: selectableCard({ isDisabled: true }),
  },
  {
    id: "selectable-card-selected-disabled",
    width: W,
    node: selectableCard({ isSelected: true, isDisabled: true }),
  },
  ...([false, true] as const).map((isSelected) => ({
    id: `selectable-card-indicator-radio${isSelected ? "-selected" : ""}`,
    width: W,
    node: selectableCard({ indicator: "radio", isSelected }),
  })),
  {
    id: "selectable-card-indicator-none",
    width: W,
    node: selectableCard({ indicator: "none", isSelected: true }),
  },
  {
    id: "selectable-card-hover",
    width: W,
    node: selectableCard(),
    state: HOVER,
  },
  {
    id: "selectable-card-hover-selected",
    width: W,
    node: selectableCard({ isSelected: true }),
    state: HOVER,
  },
  {
    id: "selectable-card-focus",
    width: W,
    node: ringRoom(selectableCard({ isSelected: true })),
    state: { pseudo: "focus-visible", target: "Pro plan" },
  },
  {
    // The kit draws a required checkbox inside a span of its own.
    id: "selectable-card-focus-required",
    width: W,
    node: ringRoom(selectableCard({ isSelected: true, isRequired: true })),
    state: { pseudo: "focus-visible", target: "Pro plan" },
  },
];
