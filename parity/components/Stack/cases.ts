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
];
