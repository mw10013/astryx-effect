import type { CodeProps } from "#astryx-effect/Code.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { vstack, W } from "#parity/shared/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Code: {
      readonly props: Omit<CodeProps, "xstyle">;
      readonly children: readonly string[];
    };
  }
}

const code = (props: Omit<CodeProps, "xstyle">, children: string): Node => ({
  component: "Code",
  props,
  children: [children],
});
const line = (
  type: "body" | "supporting" | "display-2",
  ...children: Child[]
) => ({ component: "Text", props: { type }, children }) as const satisfies Node;

export const cases: readonly Case[] = [
  {
    id: "code-in-text",
    width: W,
    node: line(
      "body",
      "Run ",
      code({}, "npm install"),
      " and then ",
      code({}, "a-very-long-command --with-a-long-flag=and-a-long-value"),
      " to finish.",
    ),
  },
  {
    id: "code-colors",
    width: W,
    node: {
      component: "Text",
      props: { color: "accent" },
      children: [
        code({ color: "primary" }, "primary"),
        " ",
        code({ color: "secondary" }, "secondary"),
        " ",
        code({ color: "inherit" }, "inherit"),
      ],
    },
  },
  {
    id: "code-size-inherit",
    width: W,
    node: vstack(
      { gap: 3 },
      line("display-2", "Large ", code({ size: "inherit" }, "code")),
      line("supporting", "Small ", code({ size: "inherit" }, "code")),
    ),
  },
];
