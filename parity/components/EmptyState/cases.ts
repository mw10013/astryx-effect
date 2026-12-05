import { Inbox as InboxSvg } from "lucide-static";

import type { EmptyStateProps as PortEmptyStateProps } from "#astryx-effect/EmptyState.ts";
import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { W } from "#parity/shared/cases.ts";

const Inbox = svg(InboxSvg);

// A Lucide icon, which each host draws as its Icon at `lg`, and the actions
// as the node's children.
type EmptyStateProps = Omit<
  PortEmptyStateProps<never>,
  "xstyle" | "icon" | "actions"
> & {
  readonly icon?: Glyph | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly EmptyState: {
      readonly props: EmptyStateProps;
      readonly children: readonly Child[];
    };
  }
}

const emptyState = (props: EmptyStateProps, ...actions: Child[]): Node => ({
  component: "EmptyState",
  props,
  children: actions,
});
const button = (label: string, variant: "primary" | "secondary"): Node => ({
  component: "Button",
  props: { label, variant },
  children: [],
});

const TITLE = "No messages";
const DESCRIPTION = "You're all caught up. New messages show up here.";

export const cases: readonly Case[] = [
  { id: "empty-state-title", width: W, node: emptyState({ title: TITLE }) },
  {
    id: "empty-state-description",
    width: W,
    node: emptyState({ title: TITLE, description: DESCRIPTION }),
  },
  {
    id: "empty-state-full",
    width: W,
    node: emptyState(
      { title: TITLE, description: DESCRIPTION, icon: Inbox },
      button("Compose", "primary"),
      button("Refresh", "secondary"),
    ),
  },
  {
    id: "empty-state-compact",
    width: W,
    node: emptyState(
      { title: TITLE, description: DESCRIPTION, icon: Inbox, isCompact: true },
      button("Compose", "primary"),
      button("Refresh", "secondary"),
    ),
  },
  {
    id: "empty-state-heading-level-1",
    width: W,
    node: emptyState({ title: TITLE, headingLevel: 1 }),
  },
  {
    id: "empty-state-long",
    width: W,
    node: emptyState({
      title: "No line items match the filters on this invoice",
      description:
        "No line on this invoice matches the current filters. Clear them, or widen the date range, to see every line again.",
    }),
  },
];
