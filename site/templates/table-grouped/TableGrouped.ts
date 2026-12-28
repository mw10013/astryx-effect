import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { Avatar } from "astryx-effect/Avatar.ts";
import { Badge } from "astryx-effect/Badge.ts";
import { BottomSheet } from "astryx-effect/BottomSheet.ts";
import { Button } from "astryx-effect/Button.ts";
import { Center } from "astryx-effect/Center.ts";
import { AlertDialog, Dialog, DialogHeader } from "astryx-effect/Dialog.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
  LayoutPanel,
} from "astryx-effect/Layout.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { Popover } from "astryx-effect/Popover.ts";
import {
  applyFilters,
  PowerSearch,
  type PowerSearchConfig,
  PowerSearchFilter,
} from "astryx-effect/PowerSearch.ts";
import { RadioList } from "astryx-effect/RadioList.ts";
import { ResizeHandle } from "astryx-effect/ResizeHandle.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { StatusDot } from "astryx-effect/StatusDot.ts";
import {
  pixel,
  proportional,
  Table,
  type TableColumn,
} from "astryx-effect/Table.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";
import {
  ArrowRight as ArrowRightSvg,
  ChartColumn as ChartColumnSvg,
  Copy as CopySvg,
  Ellipsis as EllipsisSvg,
  Pencil as PencilSvg,
  Tag as TagSvg,
  Trash2 as Trash2Svg,
  User as UserSvg,
} from "lucide-static";

import {
  type Task,
  type TaskPriority,
  TASKS,
  type TaskStatus,
} from "./tasks.ts";

const ArrowRight = svg(ArrowRightSvg);
const ChartColumn = svg(ChartColumnSvg);
const Copy = svg(CopySvg);
const Ellipsis = svg(EllipsisSvg);
const Pencil = svg(PencilSvg);
const Tag = svg(TagSvg);
const Trash2 = svg(Trash2Svg);
const User = svg(UserSvg);

const STATUS_DOT = {
  in_progress: "accent",
  todo: "warning",
  backlog: "neutral",
  done: "success",
} as const satisfies Record<TaskStatus, string>;

const STATUS_LABEL: Readonly<Record<TaskStatus, string>> = {
  in_progress: "In Progress",
  todo: "Todo",
  backlog: "Backlog",
  done: "Done",
};

const PRIORITY_COLOR = {
  urgent: "primary",
  high: "primary",
  medium: "secondary",
  low: "disabled",
  none: "disabled",
} as const satisfies Record<TaskPriority, string>;

const PRIORITY_LABEL: Readonly<Record<TaskPriority, string>> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
  none: "None",
};

const GroupBy = Schema.Literals([
  "none",
  "status",
  "priority",
  "project",
  "assignee",
]);
type GroupBy = typeof GroupBy.Type;

const GROUP_BY_OPTIONS: readonly {
  readonly value: GroupBy;
  readonly label: string;
}[] = [
  { value: "none", label: "None" },
  { value: "status", label: "Status" },
  { value: "priority", label: "Priority" },
  { value: "project", label: "Project" },
  { value: "assignee", label: "Assignee" },
];

/** A task's group is its visible label, which also names the group's toggle. */
const groupOf = (groupBy: Exclude<GroupBy, "none">, task: Task) => {
  switch (groupBy) {
    case "status": {
      return STATUS_LABEL[task.status];
    }
    case "priority": {
      return task.priority === "none"
        ? "No priority"
        : PRIORITY_LABEL[task.priority];
    }
    case "project":
    case "assignee": {
      return task[groupBy] === "" ? "—" : task[groupBy];
    }
  }
};

const enumField = <V extends string>(
  key: string,
  label: string,
  labels: Readonly<Record<V, string>>,
) => ({
  key,
  label,
  operators: [
    {
      key: "is",
      label: "is",
      value: {
        type: "enum" as const,
        values: (Object.keys(labels) as V[]).map((value) => ({
          value,
          label: labels[value],
        })),
      },
    },
  ],
});

const textField = (key: string, label: string) => ({
  key,
  label,
  operators: [
    { key: "contains", label: "contains", value: { type: "string" as const } },
  ],
});

const SEARCH: PowerSearchConfig = {
  name: "IssueSearch",
  fields: [
    enumField("status", "Status", STATUS_LABEL),
    enumField("priority", "Priority", PRIORITY_LABEL),
    textField("title", "Title"),
    textField("assignee", "Assignee"),
    textField("project", "Project"),
  ],
};

const styles = stylex.create({
  page: { height: "100%" },
  subtitle: { flexShrink: 1000 },
  focusTarget: { outlineStyle: "none" },
});

const EMPTY_DRAFT = {
  title: "",
  status: "todo",
  priority: "none",
  project: "",
};

const TableGroupedMessage = UiSchema.TaggedEnum({
  ChangedViewport: { isNarrow: Schema.Boolean },
  Filtered: { filters: Schema.Array(PowerSearchFilter) },
  ToggledOptions: { isOpen: Schema.Boolean },
  PickedGroupBy: { groupBy: GroupBy },
  ToggledGroups: { groups: Schema.Array(Schema.String) },
  OpenedTask: { id: Schema.String },
  ClosedTask: {},
  FocusedActions: { isFound: Schema.Boolean },
  ResizedDetails: { size: Schema.Number },
  ToggledActions: { id: Schema.NullOr(Schema.String) },
  PickedAction: { id: Schema.String, action: Schema.String },
  CancelledDelete: {},
  ConfirmedDelete: {},
  ToggledCreate: { isOpen: Schema.Boolean },
  ChangedDraft: {
    field: Schema.Literals(["title", "status", "priority", "project"]),
    value: Schema.String,
  },
  PressedCreate: {},
});
type Message = typeof TableGroupedMessage.Type;

const ActionsButton = Html.ref("TableGrouped.actions", "button");
const PageTitle = Html.ref("TableGrouped.title", "h1");

const statusDot = (h: Html.H<Message>, status: TaskStatus) =>
  StatusDot(h, { variant: STATUS_DOT[status], label: STATUS_LABEL[status] });

const priorityIcon = (h: Html.H<Message>, priority: TaskPriority) =>
  Icon(h, { icon: ChartColumn, size: "sm", color: PRIORITY_COLOR[priority] });

const ACTIONS = [
  { value: "edit", label: "Edit issue", icon: Pencil },
  { value: "assigning", label: "Assign to...", icon: User },
  { value: "labeling", label: "Add label", icon: Tag },
  { value: "duplicate", label: "Duplicate", icon: Copy },
  { value: "moving", label: "Move to project", icon: ArrowRight },
  { value: "delete", label: "Delete issue", icon: Trash2 },
];

const demoOf = (id: string, action: string) => {
  switch (action) {
    case "edit": {
      return `Demo: editing ${id} would open here`;
    }
    case "duplicate": {
      return `Demo: ${id} would be duplicated here`;
    }
    default: {
      return `Demo: ${action} ${id} would happen here`;
    }
  }
};

const actionsMenu = (h: Html.H<Message>, task: Task, isOpen: boolean) =>
  DropdownMenu(h, {
    key: `actions-${task.id}`,
    props: { open: isOpen, items: ACTIONS },
    onEmit: {
      RequestedOpen: () => TableGroupedMessage.ToggledActions({ id: task.id }),
      RequestedClose: () => TableGroupedMessage.ToggledActions({ id: null }),
      Picked: ({ value }) =>
        TableGroupedMessage.PickedAction({ id: task.id, action: value }),
      Highlighted: () => undefined,
      RequestedQuery: () => undefined,
      Settled: () => undefined,
    },
    items: ACTIONS.flatMap(({ value, icon }) =>
      value === "delete"
        ? [{ type: "divider" as const }, { value, icon }]
        : [{ value, icon }],
    ),
    button: {
      label: `Actions for ${task.id}`,
      variant: "ghost",
      size: "sm",
      icon: Icon(h, { icon: Ellipsis, size: "sm" }),
      isIconOnly: true,
      element: h.button.ref(ActionsButton.at(task.id)),
    },
    hasChevron: false,
  });

const secondary = (h: Html.H<Message>, text: string) =>
  Text(h, { type: "supporting", color: "secondary" }).children(text);

const columns = (
  h: Html.H<Message>,
  openActions: string | null,
): readonly TableColumn<Task, Message>[] => [
  {
    key: "status",
    header: VisuallyHidden(h).children("Status"),
    width: pixel(44),
    renderCell: ({ status }) =>
      Center(h, { axis: "horizontal" }).children(statusDot(h, status)),
  },
  {
    key: "title",
    header: "Issue",
    width: proportional(1, { minWidth: 280 }),
    renderCell: ({ id, title, subtitle, priority }) =>
      HStack(h, { gap: 3, vAlign: "center" }).children(
        priorityIcon(h, priority),
        secondary(h, id),
        Text(h, { type: "body", maxLines: 1 }).children(title),
        subtitle !== "" &&
          Text(h, {
            type: "body",
            color: "secondary",
            maxLines: 1,
            xstyle: styles.subtitle,
          }).children(`› ${subtitle}`),
      ),
  },
  {
    key: "project",
    header: "Project",
    width: pixel(180),
    renderCell: ({ project }) =>
      project === ""
        ? secondary(h, "—")
        : Text(h, { type: "body", maxLines: 1 }).children(project),
  },
  {
    key: "created",
    header: "Created",
    width: pixel(88),
    renderCell: ({ created }) => secondary(h, created),
  },
  {
    key: "updated",
    header: "Updated",
    width: pixel(88),
    renderCell: ({ updated }) => secondary(h, updated),
  },
  {
    key: "assignee",
    header: "Assignee",
    width: pixel(88),
    renderCell: ({ id, assignee }) =>
      Avatar(h, { key: `assignee-${id}`, name: assignee, size: "sm" }),
  },
  {
    key: "actions",
    header: VisuallyHidden(h).children("Actions"),
    width: pixel(56),
    renderCell: (task) => actionsMenu(h, task, openActions === task.id),
  },
];

const taskDetails = (h: Html.H<Message>, task: Task) => {
  const mark = (icon: View.Input<Message>, text: string) =>
    HStack(h, { gap: 2, vAlign: "center" }).children(
      icon,
      Text(h, { type: "body" }).children(text),
    );
  return VStack(h, { gap: 4 }).children(
    HStack(h, { gap: 2, vAlign: "center" }).children(
      VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(
        secondary(h, task.id),
      ),
      Button(h, {
        label: "Close panel",
        variant: "ghost",
        size: "sm",
        icon: Icon(h, { icon: "close", size: "sm" }),
        isIconOnly: true,
        onPress: TableGroupedMessage.ClosedTask(),
      }),
    ),
    VStack(h, { gap: 1 }).children(
      Heading(h, { level: 3, accessibilityLevel: 2 }).children(task.title),
      task.subtitle !== "" &&
        Text(h, { type: "body", color: "secondary" }).children(task.subtitle),
    ),
    MetadataList(h, { label: { position: "start" } }, [
      {
        label: "Status",
        children: mark(statusDot(h, task.status), STATUS_LABEL[task.status]),
      },
      {
        label: "Priority",
        children: mark(
          priorityIcon(h, task.priority),
          PRIORITY_LABEL[task.priority],
        ),
      },
      {
        label: "Assignee",
        children: HStack(h, { gap: 2, vAlign: "center" }).children(
          Avatar(h, { key: "details-avatar", name: task.assignee, size: "sm" }),
          Text(h, { type: "body" }).children(task.assignee),
        ),
      },
      { label: "Project", children: task.project === "" ? "—" : task.project },
      { label: "Created", children: task.created },
      { label: "Updated", children: task.updated },
    ]),
    task.tags.length > 0 && [
      Divider(h),
      VStack(h, { gap: 2 }).children(
        Text(h, { type: "label" }).children("Labels"),
        HStack(h, { gap: 2 }).children(
          task.tags.map((label) => Badge(h, { variant: "neutral", label })),
        ),
      ),
    ],
  );
};

export const TableGrouped = Html.component({
  name: "TableGrouped",
  model: Schema.Struct({
    isNarrow: Schema.Boolean,
    filters: Schema.Array(PowerSearchFilter),
    groupBy: GroupBy,
    collapsedGroups: Schema.Array(Schema.String),
    areOptionsOpen: Schema.Boolean,
    openId: Schema.NullOr(Schema.String),
    /** Kept while the sheet slides away. */
    detailsId: Schema.NullOr(Schema.String),
    detailsWidth: Schema.Number,
    openActions: Schema.NullOr(Schema.String),
    deleting: Schema.NullOr(Schema.String),
    isCreating: Schema.Boolean,
    draft: Schema.Struct({
      title: Schema.String,
      status: Schema.String,
      priority: Schema.String,
      project: Schema.String,
    }),
  }),
  message: TableGroupedMessage,
}).make({
  init: () => ({
    isNarrow: false,
    filters: [],
    groupBy: "status",
    collapsedGroups: [],
    areOptionsOpen: false,
    openId: null,
    detailsId: null,
    detailsWidth: 360,
    openActions: null,
    deleting: null,
    isCreating: false,
    draft: EMPTY_DRAFT,
  }),
  update: {
    ChangedViewport: ($, { isNarrow }) =>
      $.evolve({ isNarrow: () => isNarrow }),
    Filtered: ($, { filters }) => $.evolve({ filters: () => filters }),
    ToggledOptions: ($, { isOpen }) =>
      $.evolve({ areOptionsOpen: () => isOpen }),
    PickedGroupBy: ($, { groupBy }) =>
      $.evolve({ groupBy: () => groupBy, collapsedGroups: () => [] }),
    ToggledGroups: ($, { groups }) =>
      $.evolve({ collapsedGroups: () => groups }),
    OpenedTask: ($, { id }) =>
      $.evolve({ openId: () => id, detailsId: () => id }),
    ClosedTask: ($) => {
      const { openId, isNarrow } = $.model;
      const closed = $.evolve({ openId: () => null });
      // A sheet gives the focus back itself.
      return openId === null || isNarrow
        ? closed
        : closed.run(
            HtmlCommand.Focus.make({ ref: ActionsButton.at(openId) }).pipe(
              Command.map(({ found }) =>
                TableGroupedMessage.FocusedActions({ isFound: found }),
              ),
            ),
          );
    },
    // A filter or a closed group may have taken the row away.
    FocusedActions: ($, { isFound }) =>
      isFound
        ? $.model
        : $.evolve({}).run(
            HtmlCommand.Focus.make({ ref: PageTitle }).pipe(Command.asNoop),
          ),
    ResizedDetails: ($, { size }) => $.evolve({ detailsWidth: () => size }),
    ToggledActions: ($, { id }) => $.evolve({ openActions: () => id }),
    PickedAction: ($, { id, action }) => {
      const closed = $.evolve({
        openActions: () => null,
        deleting: () => (action === "delete" ? id : null),
      });
      return action === "delete"
        ? closed
        : closed.send(
            ToastProvider,
            showToast({
              body: demoOf(id, action),
              uniqueID: `${action}-${id}`,
            }),
          );
    },
    CancelledDelete: ($) => $.evolve({ deleting: () => null }),
    ConfirmedDelete: ($) => {
      const id = $.model.deleting ?? "";
      return $.evolve({ deleting: () => null }).send(
        ToastProvider,
        showToast({
          body: `Demo: ${id} would be deleted here`,
          uniqueID: `delete-${id}`,
        }),
      );
    },
    ToggledCreate: ($, { isOpen }) =>
      $.evolve({ isCreating: () => isOpen, draft: () => EMPTY_DRAFT }),
    ChangedDraft: ($, { field, value }) =>
      $.evolve({ draft: (draft) => ({ ...draft, [field]: value }) }),
    PressedCreate: ($) => {
      const title = $.model.draft.title.trim();
      return $.evolve({ isCreating: () => false }).send(
        ToastProvider,
        showToast({
          body: `Demo: ${title === "" ? "the issue" : `“${title}”`} would be created here`,
          uniqueID: "create",
        }),
      );
    },
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery("(max-width: 767px)", (isNarrow) =>
      TableGroupedMessage.ChangedViewport({ isNarrow }),
    ),
  ],
  view: (h, model) => {
    const { groupBy, isNarrow, openId, draft } = model;
    const tasks = applyFilters(model.filters, TASKS);
    const details = TASKS.find(({ id }) => id === model.detailsId);
    const resizable = { size: model.detailsWidth, minSize: 280, maxSize: 500 };

    const options = Popover(h, {
      key: "options",
      label: "Grouping options",
      width: 320,
      props: { open: model.areOptionsOpen, side: "bottom", align: "end" },
      onEmit: {
        RequestedOpen: () =>
          TableGroupedMessage.ToggledOptions({ isOpen: true }),
        RequestedClose: () =>
          TableGroupedMessage.ToggledOptions({ isOpen: false }),
        Settled: () => undefined,
      },
      content: RadioList(
        h,
        {
          label: "Group by",
          props: { value: groupBy, name: "group-by" },
          onEmit: {
            Picked: ({ value }) =>
              TableGroupedMessage.PickedGroupBy({ groupBy: value as GroupBy }),
          },
        },
        GROUP_BY_OPTIONS,
      ),
      view: (popover) =>
        Button(h, {
          label: "View Options",
          variant: "secondary",
          element: popover.trigger({ element: h.button }),
        }),
    });

    const page = Layout(h, {
      height: "fill",
      header: LayoutHeader(
        h,
        { hasDivider: true, padding: 4 },
        VStack(h, { gap: 4 }).children(
          HStack(h, { gap: 3, vAlign: "center", wrap: "wrap" }).children(
            VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(
              Heading(h, { level: 1, xstyle: styles.focusTarget })
                .ref(PageTitle)
                .attr("tabindex", "-1")
                .children("All Issues"),
            ),
            Button(h, {
              label: "Create issue",
              variant: "primary",
              size: "lg",
              onPress: TableGroupedMessage.ToggledCreate({ isOpen: true }),
            }),
          ),
          HStack(h, { gap: 2, vAlign: "center" }).children(
            VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(
              PowerSearch(h, {
                key: "search",
                config: SEARCH,
                label: "Filter issues",
                placeholder: "Filter issues...",
                resultCount: `${String(tasks.length)} issue${tasks.length === 1 ? "" : "s"}`,
                props: { filters: model.filters },
                onEmit: {
                  Changed: ({ filters }) =>
                    TableGroupedMessage.Filtered({ filters }),
                },
              }),
            ),
            options,
          ),
        ),
      ),
      content: LayoutContent(h, { role: "main", padding: 0 }).children(
        Table(h, {
          "aria-label": "Issues",
          data: tasks,
          columns: columns(h, model.openActions),
          idKey: "id",
          density: "balanced",
          dividers: "rows",
          textOverflow: "truncate",
          hasHover: true,
          groupedRows:
            groupBy === "none"
              ? undefined
              : {
                  groupBy: (task) => groupOf(groupBy, task),
                  collapsedGroups: model.collapsedGroups,
                  onCollapsedGroupsChange: (groups) =>
                    TableGroupedMessage.ToggledGroups({ groups }),
                  renderGroupHeader: ({ key, items }) =>
                    HStack(h, { gap: 2, vAlign: "center" }).children(
                      Text(h, { type: "body", weight: "bold" }).children(key),
                      Badge(h, {
                        variant: "neutral",
                        label: String(items.length),
                      }),
                    ),
                },
          rowPress: {
            onRowPress: ({ id }) => TableGroupedMessage.OpenedTask({ id }),
            currentKey: openId,
          },
        }),
      ),
      end: !isNarrow &&
        openId !== null &&
        details !== undefined && [
          ResizeHandle(h, {
            key: "details-handle",
            resizable,
            isReversed: true,
            isAlwaysVisible: false,
            label: "Resize task details",
            onEmit: {
              Resized: ({ size }) =>
                TableGroupedMessage.ResizedDetails({ size }),
              Committed: () => undefined,
              Toggled: () => undefined,
            },
          }),
          LayoutPanel(h, {
            hasDivider: true,
            resizable,
            padding: 4,
            role: "complementary",
            label: "Task details",
          }).children(taskDetails(h, details)),
        ],
    });

    const sheet = BottomSheet(
      h,
      {
        key: "details-sheet",
        label: "Task details",
        height: "hug",
        props: { open: isNarrow && openId !== null },
        onEmit: {
          RequestedOpen: () => undefined,
          RequestedClose: () => TableGroupedMessage.ClosedTask(),
          Settled: () => undefined,
          Snapped: () => undefined,
        },
      },
      () => (details === undefined ? VStack(h) : taskDetails(h, details)),
    );

    const draftInput = (
      field: "title" | "project",
      label: string,
      placeholder: string,
    ) =>
      TextInput(h, {
        key: `draft-${field}`,
        label,
        placeholder,
        props: { value: draft[field] },
        onUpdate: ({ value }) =>
          TableGroupedMessage.ChangedDraft({ field, value }),
      });
    const draftSelector = (
      field: "status" | "priority",
      label: string,
      labels: Readonly<Record<string, string>>,
    ) =>
      Selector(h, {
        key: `draft-${field}`,
        label,
        props: {
          value: draft[field],
          items: Object.entries(labels).map(([value, text]) => ({
            value,
            label: text,
          })),
        },
        onEmit: {
          Picked: ({ value }) =>
            typeof value === "string"
              ? TableGroupedMessage.ChangedDraft({ field, value })
              : undefined,
        },
      });
    const createDialog = Dialog(
      h,
      {
        key: "create",
        props: { open: model.isCreating, id: "table-grouped-create" },
        onEmit: {
          RequestedOpen: () => undefined,
          RequestedClose: () =>
            TableGroupedMessage.ToggledCreate({ isOpen: false }),
          Settled: () => undefined,
        },
      },
      (dialog) =>
        Layout(h, {
          header: DialogHeader(h, dialog, { title: "Create Issue" }),
          content: LayoutContent(h, { padding: 4 }).children(
            VStack(h, { gap: 4 }).children(
              draftInput("title", "Title", "Issue title"),
              draftSelector("status", "Status", {
                in_progress: "In Progress",
                todo: "Todo",
                backlog: "Backlog",
              }),
              draftSelector("priority", "Priority", {
                ...PRIORITY_LABEL,
                none: "No priority",
              }),
              draftInput("project", "Project", "Project name"),
            ),
          ),
          footer: LayoutFooter(
            h,
            { hasDivider: true },
            HStack(h, { gap: 2, hAlign: "end" }).children(
              Button(h, {
                label: "Cancel",
                variant: "secondary",
                element: dialog.close(h.button),
              }),
              Button(h, {
                label: "Create",
                variant: "primary",
                onPress: TableGroupedMessage.PressedCreate(),
              }),
            ),
          ),
        }),
    );

    const deleteDialog = AlertDialog(
      h,
      {
        key: "delete",
        props: { open: model.deleting !== null, id: "table-grouped-delete" },
        onEmit: {
          RequestedOpen: () => undefined,
          RequestedClose: () => TableGroupedMessage.CancelledDelete(),
          Settled: () => undefined,
        },
      },
      (dialog) =>
        Layout(h, {
          content: LayoutContent(h).children(
            dialog
              .title(Heading(h, { level: 2 }))
              .children(`Delete ${model.deleting ?? "issue"}?`),
            dialog
              .description(Text(h, { as: "p", color: "secondary" }))
              .children("This demo won't delete anything."),
          ),
          footer: LayoutFooter(
            h,
            {},
            HStack(h, { gap: 2, hAlign: "end" }).children(
              Button(h, {
                label: "Cancel",
                variant: "ghost",
                element: dialog.close(h.button),
              }),
              Button(h, {
                label: "Delete issue",
                variant: "destructive",
                onPress: TableGroupedMessage.ConfirmedDelete(),
              }),
            ),
          ),
        }),
    );

    return h.div
      .class(stylex.props(styles.page).className ?? "")
      .children(page, sheet, createDialog, deleteDialog);
  },
});
