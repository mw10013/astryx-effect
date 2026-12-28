import type { Case, Node } from "#parity/cases.ts";
import { vstack, W } from "#parity/shared/cases.ts";

interface DrawerProps {
  readonly count?: number | undefined;
  readonly label?: string | undefined;
  readonly isCollapsed?: boolean | undefined;
  readonly collapsedSummary?: string | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ChatComposerDrawer: {
      readonly props: DrawerProps;
      readonly children: readonly [string];
    };
  }
}

const drawer = (props: DrawerProps): Node => ({
  component: "ChatComposerDrawer",
  props,
  children: ["sales-report.csv"],
});

const FILES = { count: 3, label: "Attachments" };

export const cases: readonly Case[] = [
  { id: "chat-composer-drawer-plain", width: W, node: drawer({}) },
  { id: "chat-composer-drawer-open", width: W, node: drawer(FILES) },
  {
    id: "chat-composer-drawer-collapsed",
    width: W,
    node: drawer({ ...FILES, isCollapsed: true }),
  },
  {
    id: "chat-composer-drawer-summary",
    width: W,
    node: drawer({
      ...FILES,
      isCollapsed: true,
      collapsedSummary: "Two files and a photo",
    }),
  },
  ...(["hover", "focus-visible"] as const).map((pseudo) => ({
    id: `chat-composer-drawer-${pseudo}`,
    width: W,
    node: vstack({ padding: 2 }, drawer({ ...FILES, isCollapsed: true })),
    state: { pseudo, target: "Expand Attachments" },
  })),
];
