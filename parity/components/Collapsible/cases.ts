import type { CollapsibleChevronPosition } from "#astryx-effect/Collapsible.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, W } from "#parity/shared/cases.ts";

interface CollapsibleProps {
  readonly trigger: string;
  readonly body: string;
  readonly isOpen: boolean;
  readonly isDisabled?: boolean | undefined;
  readonly chevronPosition?: CollapsibleChevronPosition | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Collapsible: {
      readonly props: CollapsibleProps;
      readonly children: readonly [];
    };
  }
}

const collapsible = (props: Partial<CollapsibleProps> = {}): Node => ({
  component: "Collapsible",
  props: {
    trigger: "Folders",
    body: "clogs-001, alicia-orig-002",
    isOpen: true,
    ...props,
  },
  children: [],
});

export const cases: readonly Case[] = [
  { id: "collapsible-open", width: W, node: collapsible() },
  {
    id: "collapsible-closed",
    width: W,
    node: collapsible({ isOpen: false }),
  },
  {
    id: "collapsible-start",
    width: W,
    node: collapsible({ chevronPosition: "start" }),
  },
  {
    id: "collapsible-start-closed",
    width: W,
    node: collapsible({ chevronPosition: "start", isOpen: false }),
  },
  {
    id: "collapsible-disabled",
    width: W,
    node: collapsible({ isOpen: false, isDisabled: true }),
  },
  ...(["hover", "active"] as const).map((pseudo) => ({
    id: `collapsible-${pseudo}`,
    width: W,
    node: collapsible({ isOpen: false }),
    state: { pseudo, target: "Folders" },
  })),
  {
    id: "collapsible-focus-visible",
    width: W,
    node: ringRoom(collapsible({ isOpen: false })),
    state: { pseudo: "focus-visible", target: "Folders" },
  },
];
