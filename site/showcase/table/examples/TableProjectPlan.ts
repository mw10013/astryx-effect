import { Card } from "astryx-effect/Card.ts";
import { pixel, Table, type TableRowStatusMark } from "astryx-effect/Table.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

interface Task {
  readonly id: string;
  readonly task: string;
  readonly phase: string;
  readonly owner: string;
  readonly due: string;
  readonly effort: string;
  readonly isLate?: boolean;
  readonly children?: readonly Task[];
}

const TASKS: readonly Task[] = [
  {
    id: "research",
    task: "Customer research",
    phase: "Discovery",
    owner: "Mei Tanaka",
    due: "Mar 14",
    effort: "8 days",
    children: [
      {
        id: "interviews",
        task: "Ten interviews",
        phase: "Discovery",
        owner: "Mei Tanaka",
        due: "Mar 7",
        effort: "5 days",
      },
      {
        id: "summary",
        task: "Written summary",
        phase: "Discovery",
        owner: "Priya Nair",
        due: "Mar 14",
        effort: "3 days",
        isLate: true,
      },
    ],
  },
  {
    id: "checkout",
    task: "New checkout",
    phase: "Build",
    owner: "Tomás Rivera",
    due: "Apr 18",
    effort: "15 days",
    children: [
      {
        id: "cards",
        task: "Saved cards",
        phase: "Build",
        owner: "Tomás Rivera",
        due: "Apr 4",
        effort: "6 days",
      },
      {
        id: "receipts",
        task: "Email receipts",
        phase: "Build",
        owner: "Dana Whitfield",
        due: "Apr 18",
        effort: "9 days",
      },
    ],
  },
  {
    id: "launch",
    task: "Launch checklist",
    phase: "Build",
    owner: "Priya Nair",
    due: "Apr 25",
    effort: "2 days",
  },
];

const LATE: TableRowStatusMark = { status: "warning", label: "Late" };

const Keys = Schema.Array(Schema.String);

const TableProjectPlanMessage = UiSchema.TaggedEnum({
  ChangedCollapsed: { keys: Keys },
  ChangedExpanded: { keys: Keys },
  ChangedSelection: { keys: Keys },
});

export const TableProjectPlan = Html.component({
  name: "TableProjectPlan",
  model: Schema.Struct({ collapsed: Keys, expanded: Keys, selected: Keys }),
  message: TableProjectPlanMessage,
}).make({
  init: () => ({
    collapsed: [],
    expanded: ["research", "checkout"],
    selected: ["summary"],
  }),
  update: ($, message) =>
    TableProjectPlanMessage.match(message, {
      ChangedCollapsed: ({ keys }) => $.evolve({ collapsed: () => keys }),
      ChangedExpanded: ({ keys }) => $.evolve({ expanded: () => keys }),
      ChangedSelection: ({ keys }) => $.evolve({ selected: () => keys }),
    }),
  view: (h, model) =>
    VStack(h, { gap: 3, width: "100%", maxWidth: 640 }).children(
      Card(h, { width: "100%" }).children(
        Table(h, {
          data: TASKS,
          idKey: "id",
          hasHover: true,
          accessibility: "grid",
          "aria-label": "Project plan",
          groupedRows: {
            groupBy: ({ phase }) => phase,
            collapsedGroups: model.collapsed,
            onCollapsedGroupsChange: (keys) =>
              TableProjectPlanMessage.ChangedCollapsed({ keys }),
          },
          tree: {
            expandedKeys: model.expanded,
            onExpandedKeysChange: (keys) =>
              TableProjectPlanMessage.ChangedExpanded({ keys }),
            getRowLabel: ({ task }) => task,
          },
          selection: {
            selectedKeys: model.selected,
            onSelectionChange: (keys) =>
              TableProjectPlanMessage.ChangedSelection({ keys }),
            getRowLabel: ({ task }) => task,
          },
          rowStatus: { getStatus: ({ isLate }) => (isLate ? LATE : null) },
          stickyColumns: { startKeys: ["task"] },
          columns: [
            { key: "task", header: "Task", width: pixel(200) },
            { key: "owner", header: "Owner", width: pixel(160) },
            { key: "due", header: "Due", width: pixel(120) },
            {
              key: "effort",
              header: "Effort",
              width: pixel(120),
              align: "end",
            },
          ],
        }),
      ),
      Text(h, { type: "supporting" }).children(
        `${String(model.selected.length)} selected`,
      ),
    ),
});
