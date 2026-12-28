import type { ChatToolCallItem } from "#astryx-effect/ChatToolCalls.ts";
import type { Case, Node } from "#parity/cases.ts";
import { LONG, ringRoom, W } from "#parity/shared/cases.ts";

type Call = Omit<ChatToolCallItem<never>, "stats" | "resultDetail"> & {
  readonly stats?: string | undefined;
  readonly resultDetail?: string | undefined;
};

interface ToolCallsProps {
  readonly calls: readonly Call[];
  readonly label?: string | undefined;
  readonly isExpanded?: boolean | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ChatToolCalls: {
      readonly props: ToolCallsProps;
      readonly children: readonly [];
    };
  }
}

const toolCalls = (props: ToolCallsProps): Node => ({
  component: "ChatToolCalls",
  props,
  children: [],
});

const READ: Call = { name: "read", target: "auth.ts", duration: "45ms" };
const EDIT: Call = {
  name: "edit",
  target: "middleware.ts",
  duration: "85ms",
  additions: 8,
  deletions: 2,
  resultDetail: "8 lines added",
};
const TEST: Call = {
  name: "bash",
  target: "vp test run",
  status: "error",
  errorMessage: "2 tests failed",
  node: "ci",
};
const CALLS = [READ, EDIT, TEST];

export const cases: readonly Case[] = [
  {
    id: "chat-tool-calls-single",
    width: W,
    node: toolCalls({ calls: [READ] }),
  },
  { id: "chat-tool-calls-error", width: W, node: toolCalls({ calls: [TEST] }) },
  {
    id: "chat-tool-calls-detail",
    width: W,
    node: ringRoom(toolCalls({ calls: [EDIT] })),
  },
  {
    id: "chat-tool-calls-stats",
    width: W,
    node: toolCalls({ calls: [{ ...EDIT, stats: "3 files", duration: "2s" }] }),
  },
  {
    id: "chat-tool-calls-long",
    width: W,
    node: toolCalls({ calls: [{ ...READ, target: LONG }] }),
  },
  { id: "chat-tool-calls-group", width: W, node: toolCalls({ calls: CALLS }) },
  {
    id: "chat-tool-calls-expanded",
    width: 480,
    node: ringRoom(toolCalls({ calls: CALLS, isExpanded: true })),
  },
  {
    id: "chat-tool-calls-label",
    width: W,
    node: toolCalls({ calls: CALLS, isExpanded: true, label: "Fixed the bug" }),
  },
  {
    id: "chat-tool-calls-hover",
    width: W,
    node: ringRoom(toolCalls({ calls: [EDIT] })),
    state: {
      pseudo: "hover",
      target: "Complete edit middleware.ts +8 -2 85ms",
    },
  },
  {
    id: "chat-tool-calls-focus-visible",
    width: W,
    node: ringRoom(toolCalls({ calls: [EDIT] })),
    state: {
      pseudo: "focus-visible",
      target: "Complete edit middleware.ts +8 -2 85ms",
    },
  },
];
