// Copyright (c) Meta Platforms, Inc. and affiliates.
// Data and layout from Astryx 0.7.35 templates/pages/kanban-board/page.tsx.
import * as stylex from "@stylexjs/stylex";
import { Badge } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { InfoTip } from "astryx-effect/InfoTip.ts";
import { Layout, LayoutContent, LayoutHeader } from "astryx-effect/Layout.ts";
import { MoreMenu } from "astryx-effect/MoreMenu.ts";
import { Section } from "astryx-effect/Section.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { SortableGroup } from "astryx-effect/SortableGroup.ts";
import { StatusDot } from "astryx-effect/StatusDot.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Toolbar } from "astryx-effect/Toolbar.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Select from "effect/ui/kit/Select";
import * as Sortable from "effect/ui/kit/SortableGroup";
import * as UiSchema from "effect/ui/UiSchema";
import {
  ArrowUpDown,
  CircleCheck,
  Funnel,
  Inbox,
  ListChecks,
  Plus,
  RefreshCw,
  Search,
} from "lucide-static";
type ColumnId = "todo" | "in-progress" | "in-review" | "done";
type Priority = "high" | "medium" | "low";

interface WorkItem {
  id: string;
  column: ColumnId;
  ref: string;
  priority: Priority;
  title: string;
  description: string;
  lastEdited: string;
  dueDate: string;
}

interface ColumnMeta {
  id: ColumnId;
  title: string;
  variant: "neutral" | "accent" | "warning" | "success";
  tooltip: string;
  emptyTitle: string;
  emptyDescription: string;
  emptyIcon: Glyph;
}
const COLUMNS: ColumnMeta[] = [
  {
    id: "todo",
    title: "To-do",
    variant: "neutral",
    tooltip: "Items assigned to this sprint, waiting to be picked up.",
    emptyTitle: "To-do is empty",
    emptyDescription: "Items pulled into this sprint appear here.",
    emptyIcon: svg(Inbox),
  },
  {
    id: "in-progress",
    title: "In progress",
    variant: "accent",
    tooltip: "Items currently in progress.",
    emptyTitle: "Nothing in progress",
    emptyDescription: "Items being worked on appear here.",
    emptyIcon: svg(RefreshCw),
  },
  {
    id: "in-review",
    title: "In review",
    variant: "warning",
    tooltip: "Items waiting for your review.",
    emptyTitle: "Nothing in review",
    emptyDescription: "Items awaiting your review appear here.",
    emptyIcon: svg(ListChecks),
  },
  {
    id: "done",
    title: "Done",
    variant: "success",
    tooltip: "Items that have been handled.",
    emptyTitle: "Nothing done yet",
    emptyDescription: "Completed items appear here.",
    emptyIcon: svg(CircleCheck),
  },
];

const PRIORITY_META: Record<
  Priority,
  { label: string; variant: "error" | "warning" | "teal" }
> = {
  high: { label: "High", variant: "error" },
  medium: { label: "Medium", variant: "warning" },
  low: { label: "Low", variant: "teal" },
};

const INITIAL_ITEMS: WorkItem[] = [
  {
    id: "t1",
    column: "todo",
    ref: "Task 4821",
    priority: "low",
    title: "Draft project kickoff brief",
    description:
      "Write a short brief outlining goals, scope, and success criteria for the upcoming project.",
    lastEdited: "2h ago",
    dueDate: "Jul 8",
  },
  {
    id: "t2",
    column: "todo",
    ref: "Task 4842",
    priority: "low",
    title: "Collect feedback from stakeholders",
    description:
      "Gather input from key stakeholders and summarize the main themes for the next review.",
    lastEdited: "1d ago",
    dueDate: "Jul 11",
  },
  {
    id: "p1",
    column: "in-progress",
    ref: "Task 4825",
    priority: "high",
    title: "Design the landing page layout",
    description:
      "Create a first-pass layout for the landing page and share it for early feedback.",
    lastEdited: "18m ago",
    dueDate: "Jul 3",
  },
  {
    id: "p2",
    column: "in-progress",
    ref: "Task 4833",
    priority: "medium",
    title: "Set up the project workspace",
    description:
      "Configure the shared workspace and invite the team so everyone has access.",
    lastEdited: "5m ago",
    dueDate: "Jul 4",
  },
  {
    id: "r1",
    column: "done",
    ref: "Task 4788",
    priority: "low",
    title: "Write the weekly status update",
    description:
      "Summarize progress, blockers, and next steps in a short update for the team.",
    lastEdited: "Yesterday",
    dueDate: "Jul 1",
  },
  {
    id: "r2",
    column: "done",
    ref: "Task 4789",
    priority: "high",
    title: "Prepare the demo walkthrough",
    description:
      "Put together a short walkthrough covering the main features for the demo.",
    lastEdited: "3d ago",
    dueDate: "Jun 30",
  },
  {
    id: "r3",
    column: "done",
    ref: "Task 4790",
    priority: "medium",
    title: "Review and merge open changes",
    description:
      "Go through the pending changes, leave comments, and merge the ones that are ready.",
    lastEdited: "4d ago",
    dueDate: "Jun 28",
  },
];

const COLUMN_WIDTH = 300;
const SIDE_BY_SIDE = "@media (min-width: 768px)";
const styles = stylex.create({
  boardColumns: {
    flexDirection: { default: "column", [SIDE_BY_SIDE]: "row" },
    overflowX: { default: "hidden", [SIDE_BY_SIDE]: "auto" },
    overflowY: { default: "auto", [SIDE_BY_SIDE]: "hidden" },
    height: "100%",
    padding: "var(--spacing-4)",
  },
  columnShell: {
    flexShrink: 0,
    flexBasis: { default: "auto", [SIDE_BY_SIDE]: COLUMN_WIDTH },
    width: { default: "100%", [SIDE_BY_SIDE]: null },
    height: { default: "auto", [SIDE_BY_SIDE]: "100%" },
  },
  toolbarDivider: {
    height: "auto",
    marginBlock: "var(--spacing-1)",
    alignSelf: "stretch",
  },
  columnEmptyState: {
    paddingBlock: "var(--spacing-10)",
  },
});
const actions = [
  ["Sort", svg(ArrowUpDown), "sort options would open"],
  ["Filter", svg(Funnel), "filters would open"],
  ["Search", svg(Search), "search across the board would open"],
] as const;
const plus = svg(Plus);
const sprints = ["003", "002", "001"].map((value) => ({
  value,
  label: `Sprint ${value}`,
}));
const tasks = new Map(INITIAL_ITEMS.map((item) => [item.id, item]));
const Message = UiSchema.TaggedEnum({
  Sprint: { value: Select.SelectValue },
  Menu: { id: Schema.NullOr(Schema.String) },
  Demo: { id: Schema.String, body: Schema.String },
  Moved: { from: Sortable.SortableGroupPlace, to: Sortable.SortableGroupPlace },
});
const Model = Schema.Struct({
  columns: Schema.Array(
    Schema.Struct({ id: Schema.String, ids: Schema.Array(Schema.String) }),
  ),
  sprint: Select.SelectValue,
  menu: Schema.NullOr(Schema.String),
});
export const KanbanBoard = Html.component({
  name: "KanbanBoard",
  model: Model,
  message: Message,
}).make({
  init: () => ({
    sprint: "003",
    menu: null,
    columns: COLUMNS.map(({ id }) => ({
      id,
      ids: INITIAL_ITEMS.filter((t) => t.column === id).map((t) => t.id),
    })),
  }),
  update: {
    Sprint: ($, { value }) => $.evolve({ sprint: () => value }),
    Menu: ($, { id }) => $.evolve({ menu: () => id }),
    Demo: ($, { id, body }) =>
      $.evolve({ menu: null }).send(
        ToastProvider,
        showToast({ uniqueID: id, body: `Demo: ${body} here` }),
      ),
    Moved: ($, { from, to }) => {
      const task = $.model.columns.find((c) => c.id === from.list)?.ids[
        from.index
      ];
      if (!task) return $.model;
      return $.evolve({
        menu: null,
        columns: (columns) =>
          columns.map(({ id, ids }) => {
            const rest = ids.filter((other) => other !== task);
            return {
              id,
              ids: id === to.list ? rest.toSpliced(to.index, 0, task) : rest,
            };
          }),
      });
    },
  },
  view: (h, model) => {
    const taskCard = (item: WorkItem, list: string, index: number) => {
      const priority = PRIORITY_META[item.priority];
      const destinations = COLUMNS.filter((c) => c.id !== list).map((c) => ({
        value: c.id,
        label: `Move to ${c.title}`,
      }));
      const menu = MoreMenu(h, {
        key: item.id,
        label: "Work item actions",
        size: "sm",
        props: {
          open: model.menu === item.id,
          items: [
            { value: "open", label: "Open" },
            { value: "assign", label: "Assign to me" },
            ...destinations,
          ],
        },
        items: [
          { value: "open" },
          { value: "assign" },
          { type: "divider" },
          ...destinations,
        ],
        onEmit: {
          RequestedOpen: () => Message.Menu({ id: item.id }),
          RequestedClose: () => Message.Menu({ id: null }),
          Picked: ({ value }) =>
            value === "open" || value === "assign"
              ? Message.Demo({
                  id: `${value}-${item.id}`,
                  body: `${item.ref} would ${value === "open" ? "open" : "be assigned to you"}`,
                })
              : Message.Moved({
                  from: { list, index },
                  to: {
                    list: value,
                    index:
                      model.columns.find((c) => c.id === value)?.ids.length ??
                      0,
                  },
                }),
          Highlighted: () => undefined,
          RequestedQuery: () => undefined,
          Settled: () => undefined,
        },
      });
      return Card(h, { padding: 3 }).children(
        VStack(h, { gap: 2 }).children(
          HStack(h, { hAlign: "between", vAlign: "start" }).children(
            HStack(h, { gap: 1, vAlign: "center", wrap: "wrap" }).children(
              Badge(h, { label: item.ref, variant: "neutral" }),
              Badge(h, priority),
            ),
            menu,
          ),
          VStack(h, { gap: 1 }).children(
            Heading(h, { level: 4, accessibilityLevel: 3 }).children(
              item.title,
            ),
            Text(h, {
              type: "supporting",
              color: "secondary",
              maxLines: 2,
            }).children(item.description),
          ),
          Text(h, { type: "supporting", color: "secondary" }).children(
            `Edited ${item.lastEdited} · Due ${item.dueDate}`,
          ),
        ),
      );
    };
    const lists = model.columns.map(({ id, ids }, i) => ({
      id,
      name: COLUMNS[i].title,
      rows: ids.flatMap((task, index) => {
        const item = tasks.get(task);
        return item
          ? [{ id: task, name: item.title, label: taskCard(item, id, index) }]
          : [];
      }),
    }));
    const board = SortableGroup(
      h,
      {
        lists,
        hasDividers: false,
        onEmit: ({ from, to }) => Message.Moved({ from, to }),
      },
      (list) =>
        HStack(h, { gap: 4, xstyle: styles.boardColumns }).children(
          COLUMNS.map((meta, i) => {
            const count = lists[i].rows.length;
            return Card(h, {
              variant: "muted",
              padding: 0,
              xstyle: styles.columnShell,
            }).children(
              Layout(h, {
                height: "fill",
                header: LayoutHeader(
                  h,
                  { hasDivider: true, padding: 3 },
                  HStack(h, { hAlign: "between", vAlign: "center" }).children(
                    HStack(h, { gap: 2, vAlign: "center" }).children(
                      StatusDot(h, {
                        variant: meta.variant,
                        label: `${meta.title} status`,
                      }),
                      Heading(h, { level: 4, accessibilityLevel: 2 }).children(
                        meta.title,
                      ),
                      InfoTip(h, {
                        key: meta.id,
                        content: meta.tooltip,
                        label: `About ${meta.title}`,
                      }),
                    ),
                    Text(h, {
                      type: "supporting",
                      color: "secondary",
                      hasTabularNumbers: true,
                    }).children(String(count)),
                  ),
                ),
                content: LayoutContent(h, { padding: 2 }).children(
                  count === 0
                    ? EmptyState(h, {
                        isCompact: true,
                        xstyle: styles.columnEmptyState,
                        icon: Icon(h, {
                          icon: meta.emptyIcon,
                          size: "lg",
                          color: "secondary",
                        }),
                        title: meta.emptyTitle,
                        description: meta.emptyDescription,
                      })
                    : null,
                  list(meta.id),
                ),
              }),
            );
          }),
        ),
    );
    const toolbar = Toolbar(h, {
      label: "Board actions",
      gap: 2,
      props: {
        items: [...actions.map(([value]) => ({ value })), { value: "add" }],
      },
      startContent: () => [
        Heading(h, { level: 3, accessibilityLevel: 1 }).children(
          "Sprint Board",
        ),
        Badge(h, { label: String(tasks.size), variant: "neutral" }),
      ],
      endContent: (t) =>
        HStack(h, { gap: 2, wrap: "wrap" }).children(
          Selector(h, {
            label: "Sprint",
            width: 200,
            isLabelHidden: true,
            props: { value: model.sprint, items: sprints },
            onEmit: { Picked: ({ value }) => Message.Sprint({ value }) },
          }),
          Divider(h, {
            variant: "strong",
            orientation: "vertical",
            xstyle: styles.toolbarDivider,
          }),
          HStack(h, { gap: 1, vAlign: "center" }).children(
            actions.map(([label, icon, body]) =>
              IconButton(h, {
                label,
                icon: Icon(h, { icon, size: "sm" }),
                element: t.button({
                  value: label,
                  element: h.button.on(
                    "click",
                    Message.Demo({ id: label, body }),
                  ),
                }),
              }),
            ),
          ),
          Button(h, {
            label: "Add task",
            variant: "primary",
            icon: Icon(h, { icon: plus, size: "sm" }),
            element: t.button({
              value: "add",
              element: h.button.on(
                "click",
                Message.Demo({
                  id: "add-task",
                  body: "a new task form would open",
                }),
              ),
            }),
          }),
        ),
    });
    return Section(
      h,
      { height: "100dvh" },
      Layout(h, {
        height: "fill",
        header: LayoutHeader(h, { hasDivider: true, padding: 4 }, toolbar),
        content: LayoutContent(h, { role: "main", padding: 0 }).children(board),
      }),
    );
  },
});
