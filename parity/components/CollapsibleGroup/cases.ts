import type { CollapsibleGroupLookProps } from "#astryx-effect/CollapsibleGroup.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, W } from "#parity/shared/cases.ts";

interface Item {
  readonly value: string;
  readonly trigger: string;
  readonly body: string;
  readonly isDisabled?: boolean | undefined;
}

type CollapsibleGroupProps = Omit<CollapsibleGroupLookProps, "xstyle"> & {
  readonly value: readonly string[];
  readonly items: readonly Item[];
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly CollapsibleGroup: {
      readonly props: CollapsibleGroupProps;
      readonly children: readonly [];
    };
  }
}

const ITEMS: readonly Item[] = [
  { value: "shipping", trigger: "Shipping", body: "Three to five days." },
  { value: "returns", trigger: "Returns", body: "Within 30 days." },
  { value: "gifts", trigger: "Gift cards", body: "They never expire." },
];

const group = (props: Partial<CollapsibleGroupProps> = {}): Node => ({
  component: "CollapsibleGroup",
  props: { value: ["returns"], items: ITEMS, ...props },
  children: [],
});

export const cases: readonly Case[] = [
  { id: "collapsible-group-plain", width: W, node: group() },
  {
    id: "collapsible-group-dividers",
    width: W,
    node: group({ hasDividers: true }),
  },
  ...(["compact", "balanced", "spacious"] as const).flatMap((density) =>
    [true, false].map((hasDividers) => ({
      id: `collapsible-group-${density}${hasDividers ? "-dividers" : ""}`,
      width: W,
      node: group({ density, hasDividers }),
    })),
  ),
  {
    id: "collapsible-group-multiple",
    width: W,
    node: group({ hasDividers: true, value: ["shipping", "returns"] }),
  },
  {
    id: "collapsible-group-chevron-start",
    width: W,
    node: group({ hasDividers: true, chevronPosition: "start" }),
  },
  {
    id: "collapsible-group-disabled-item",
    width: W,
    node: group({
      hasDividers: true,
      items: ITEMS.map((item) => ({
        ...item,
        isDisabled: item.value === "gifts",
      })),
    }),
  },
  ...(["active", "focus-visible"] as const).map((pseudo) => ({
    id: `collapsible-group-${pseudo}`,
    width: W,
    node: ringRoom(group({ hasDividers: true })),
    state: { pseudo, target: "Shipping" },
  })),
];
