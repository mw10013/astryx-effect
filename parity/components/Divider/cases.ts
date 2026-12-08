import type {
  DividerOrientation,
  DividerVariant,
  DividerProps as PortDividerProps,
} from "#astryx-effect/Divider.ts";
import type { Case, Node } from "#parity/cases.ts";
import { hstack, text, vstack, W } from "#parity/shared/cases.ts";

// A text label, without `xstyle`, which each host compiles on its own.
type DividerProps = Omit<PortDividerProps<never>, "xstyle" | "label"> & {
  readonly label?: string | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Divider: {
      readonly props: DividerProps;
      readonly children: readonly [];
    };
  }
}

const divider = (props: DividerProps = {}): Node => ({
  component: "Divider",
  props,
  children: [],
});
const DIVIDER_VARIANTS = [
  "subtle",
  "strong",
] as const satisfies readonly DividerVariant[];
const DIVIDER_ORIENTATIONS = [
  "horizontal",
  "vertical",
] as const satisfies readonly DividerOrientation[];

/** The divider between two texts, along its orientation. */
const between = (orientation: DividerOrientation, props: DividerProps) =>
  orientation === "horizontal"
    ? vstack(
        { gap: 2 },
        text("Above"),
        divider({ orientation, ...props }),
        text("Below"),
      )
    : hstack(
        { gap: 2, height: 96 },
        text("Before"),
        divider({ orientation, ...props }),
        text("After"),
      );

export const cases: readonly Case[] = [
  ...DIVIDER_ORIENTATIONS.flatMap((orientation) => [
    ...DIVIDER_VARIANTS.map((variant) => ({
      id: `divider-${orientation}-${variant}`,
      width: W,
      node: between(orientation, { variant }),
    })),
    {
      id: `divider-${orientation}-label`,
      width: W,
      node: between(orientation, { label: "or" }),
    },
    {
      id: `divider-${orientation}-label-strong`,
      width: W,
      node: between(orientation, { label: "Section", variant: "strong" }),
    },
  ]),
  {
    // The card's padding is what the line reaches past.
    id: "divider-full-bleed",
    width: W,
    node: {
      component: "Card",
      props: { padding: 4 },
      children: [
        vstack(
          { gap: 3 },
          text("Above"),
          divider({ isFullBleed: true, variant: "strong" }),
          text("Below"),
        ),
      ],
    },
  },
  {
    // The card's padding is what the vertical line reaches past.
    id: "divider-vertical-full-bleed",
    width: W,
    node: {
      component: "Card",
      props: { padding: 4 },
      children: [
        hstack(
          { gap: 3, height: 96 },
          text("Before"),
          divider({
            orientation: "vertical",
            isFullBleed: true,
            variant: "strong",
          }),
          text("After"),
        ),
      ],
    },
  },
];
