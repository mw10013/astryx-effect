import type { Case, Node } from "#parity/cases.ts";
import { W } from "#parity/shared/cases.ts";

interface Props {
  readonly type: "single" | "multiple";
  readonly orientation: "horizontal" | "vertical";
  readonly isDisabled?: boolean | undefined;
  readonly isLabelHidden?: boolean | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly SelectableCardGroup: {
      readonly props: Props;
      readonly children: readonly [];
    };
  }
}

export const plans = [
  { value: "starter", label: "Starter", width: 122 },
  { value: "team", label: "Team", width: 122 },
] as const;

const group = (props: Props): Node => ({
  component: "SelectableCardGroup",
  props,
  children: [],
});

export const cases: readonly Case[] = [
  {
    id: "selectable-card-group-horizontal",
    width: W,
    node: group({ type: "single", orientation: "horizontal" }),
  },
  {
    id: "selectable-card-group-vertical",
    width: W,
    node: group({ type: "multiple", orientation: "vertical" }),
  },
  {
    id: "selectable-card-group-disabled",
    width: W,
    node: group({
      type: "single",
      orientation: "horizontal",
      isDisabled: true,
      isLabelHidden: true,
    }),
  },
];
