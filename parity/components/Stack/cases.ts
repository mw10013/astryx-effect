import type {
  StackProps as PortStackProps,
  StackElement,
} from "#astryx-effect/Stack.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { tall, text, W } from "#parity/shared/cases.ts";

// Without `xstyle`, which each host compiles on its own; any tag.
type StackProps = Omit<PortStackProps<StackElement>, "xstyle">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Stack: {
      readonly props: StackProps;
      readonly children: readonly Child[];
    };
  }
}

const stack = (props: StackProps, ...children: Child[]): Node => ({
  component: "Stack",
  props,
  children,
});

export const cases: readonly Case[] = [
  {
    id: "stack-horizontal-align",
    width: W,
    node: stack(
      { direction: "horizontal", justify: "end", align: "center", gap: 2 },
      ...tall(),
    ),
  },
  {
    id: "stack-padding",
    width: W,
    node: stack({ padding: 4 }, text("Padding 4")),
  },
  {
    id: "stack-padding-axes",
    width: W,
    node: stack(
      { padding: 1, paddingInline: 6, paddingBlockEnd: 8 },
      text("Inline 6, block-start 1, block-end 8"),
    ),
  },
  {
    id: "stack-padding-edges",
    width: W,
    node: stack(
      {
        paddingInlineStart: 10,
        paddingInlineEnd: 0.5,
        paddingBlockStart: 3,
        paddingBlockEnd: 1.5,
      },
      text("Each edge its own step"),
    ),
  },
  ...([0, 6] as const).map((gap) => ({
    id: `stack-gap-${String(gap)}`,
    width: W,
    node: stack({ gap }, ...tall()),
  })),
  ...(["start", "center", "end"] as const).map((align) => ({
    id: `stack-vertical-halign-${align}`,
    width: W,
    node: stack({ hAlign: align, gap: 2 }, ...tall()),
  })),
  ...(["start", "center", "end"] as const).map((align) => ({
    id: `stack-horizontal-valign-${align}`,
    width: W,
    node: stack({ direction: "horizontal", vAlign: align, gap: 2 }, ...tall()),
  })),
  ...(["between", "around", "evenly"] as const).map((justify) => ({
    id: `stack-justify-${justify}`,
    width: W,
    node: stack({ direction: "horizontal", justify }, ...tall()),
  })),
  {
    id: "stack-align-stretch",
    width: W,
    node: stack({ align: "stretch", gap: 2 }, ...tall()),
  },
  {
    id: "stack-wrap",
    width: 160,
    node: stack(
      { direction: "horizontal", wrap: "wrap", gap: 2 },
      ...tall(),
      ...tall(),
    ),
  },
  {
    id: "stack-scrollable",
    width: W,
    node: stack(
      { isScrollable: true, height: 60, gap: 2 },
      ...tall(),
      ...tall(),
    ),
  },
  {
    id: "stack-sizes",
    width: W,
    node: stack(
      { width: 200, minHeight: 120, maxWidth: "50%", padding: 2 },
      text("Sized"),
    ),
  },
  {
    id: "stack-as-section",
    width: W,
    node: stack({ as: "section", gap: 2 }, ...tall()),
  },
  {
    id: "stack-padding-in-card",
    width: W,
    node: {
      component: "Card",
      props: { padding: 6 },
      children: [
        stack(
          { padding: 2 },
          {
            component: "Divider",
            props: { isFullBleed: true, variant: "strong" },
            children: [],
          },
        ),
      ],
    },
  },
  {
    id: "stack-padding-block",
    width: W,
    node: stack({ paddingBlock: 6 }, text("Block 6")),
  },
];
