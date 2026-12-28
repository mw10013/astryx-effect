import type { OverflowListLookProps } from "#astryx-effect/OverflowList.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { hstack, text, W } from "#parity/shared/cases.ts";

type OverflowListProps = Omit<
  OverflowListLookProps<never>,
  "xstyle" | "overflowRenderer"
>;

// Each child is an item, and each host draws the indicator as a "+N" Badge.
declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly OverflowList: {
      readonly props: OverflowListProps;
      readonly children: readonly Child[];
    };
  }
}

const badge = (label: string): Node => ({
  component: "Badge",
  props: { label, variant: "info" },
  children: [],
});
const TOOLS = [
  "React",
  "TypeScript",
  "StyleX",
  "Storybook",
  "Vitest",
  "Playwright",
  "ESLint",
  "Vite",
];
const list = (props: OverflowListProps, count = TOOLS.length): Node => ({
  component: "OverflowList",
  props,
  children: TOOLS.slice(0, count).map(badge),
});

export const cases: readonly Case[] = [
  { id: "overflow-list-fits", width: W, node: list({}, 3) },
  { id: "overflow-list-folds", width: W, node: list({}) },
  { id: "overflow-list-gap", width: W, node: list({ gap: 0.5 }) },
  {
    id: "overflow-list-from-start",
    width: W,
    node: list({ collapseFrom: "start" }),
  },
  {
    id: "overflow-list-max-visible",
    width: W,
    node: list({ maxVisibleItems: 2 }),
  },
  { id: "overflow-list-rows", width: W, node: list({ maxRows: 2, gap: 1 }) },
  {
    id: "overflow-list-rows-from-start",
    width: 200,
    node: list({ maxRows: 2, collapseFrom: "start" }),
  },
  {
    id: "overflow-list-narrow",
    width: 60,
    node: list({}),
  },
  {
    id: "overflow-list-in-row",
    width: W,
    node: hstack({ gap: 2, vAlign: "center" }, list({}), text("Last edited")),
  },
  {
    id: "overflow-list-in-row-max-visible",
    width: W,
    node: hstack(
      { gap: 2, vAlign: "center" },
      list({ maxVisibleItems: 1 }),
      text("Last edited"),
    ),
  },
  {
    id: "overflow-list-observe-parent",
    width: W,
    node: hstack({}, list({ behavior: "observeParent" })),
  },
];
