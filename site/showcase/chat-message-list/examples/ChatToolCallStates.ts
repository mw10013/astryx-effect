import { ChatToolCalls } from "astryx-effect/ChatToolCalls.ts";
import { CodeBlock } from "astryx-effect/CodeBlock.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const DIFF = `-const limit = 50;
+const limit = 200;`;

export const ChatToolCallStates = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4, width: "100%", maxWidth: 560 }).children(
    ChatToolCalls(h, {
      key: "group",
      label: "Raised the page limit",
      calls: [
        { name: "read", target: "src/pages.ts", duration: "31ms" },
        {
          name: "edit",
          target: "src/pages.ts",
          duration: "64ms",
          additions: 1,
          deletions: 1,
          resultDetail: CodeBlock(h, {
            code: DIFF,
            language: "typescript",
            isDiff: true,
            size: "sm",
          }),
        },
        {
          name: "bash",
          target: "vp test run src/pages.test.ts",
          status: "error",
          errorMessage: "1 of 12 tests failed",
          node: "sandbox",
          resultDetail: CodeBlock(h, {
            code: "FAIL src/pages.test.ts\n  expected 50 rows, found 200",
            size: "sm",
          }),
        },
        {
          name: "edit",
          target: "src/pages.test.ts",
          status: "running",
        },
      ],
    }),
    ChatToolCalls(h, {
      key: "single",
      calls: [
        {
          name: "query",
          target: "orders where status = 'late'",
          duration: "1.2s",
          stats: "14 rows",
          resultDetail: CodeBlock(h, {
            code: '{ "count": 14, "oldest": "2026-03-02" }',
            language: "json",
            size: "sm",
          }),
        },
      ],
    }),
    ChatToolCalls(h, {
      key: "pending",
      calls: [{ name: "deploy", target: "staging", status: "pending" }],
    }),
  );
