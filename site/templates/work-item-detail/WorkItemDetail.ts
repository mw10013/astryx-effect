import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import { colorVars, radiusVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Avatar } from "astryx-effect/Avatar.ts";
import { AvatarGroup } from "astryx-effect/AvatarGroup.ts";
import { Badge } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { CheckboxList } from "astryx-effect/CheckboxList.ts";
import { ClickableCard } from "astryx-effect/ClickableCard.ts";
import { AlertDialog, DialogHeader } from "astryx-effect/Dialog.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
  LayoutPanel,
} from "astryx-effect/Layout.ts";
import { Link } from "astryx-effect/Link.ts";
import { List } from "astryx-effect/List.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { MoreMenu } from "astryx-effect/MoreMenu.ts";
import { ProgressBar } from "astryx-effect/ProgressBar.ts";
import { Section } from "astryx-effect/Section.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { StatusDot } from "astryx-effect/StatusDot.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextArea } from "astryx-effect/TextArea.ts";
import { Timestamp } from "astryx-effect/Timestamp.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Token } from "astryx-effect/Token.ts";
import { Tokenizer } from "astryx-effect/Tokenizer.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";
import {
  ArrowLeft as ArrowLeftSvg,
  Bell as BellSvg,
  Columns3 as Columns3Svg,
  Eye as EyeSvg,
  FileText as FileTextSvg,
  Image as ImageSvg,
  Link as LinkSvg,
  Pencil as PencilSvg,
  Share2 as Share2Svg,
  Trash as TrashSvg,
} from "lucide-static";

const ArrowLeft = svg(ArrowLeftSvg);
const Bell = svg(BellSvg);
const Columns3 = svg(Columns3Svg);
const Eye = svg(EyeSvg);
const FileText = svg(FileTextSvg);
const ImageGlyph = svg(ImageSvg);
const LinkGlyph = svg(LinkSvg);
const Pencil = svg(PencilSvg);
const Share2 = svg(Share2Svg);
const Trash = svg(TrashSvg);

const NARROW_QUERY = "(max-width: 1024px)";
const PHONE_QUERY = "(max-width: 640px)";

const styles = stylex.create({
  // Anchors the page to the viewport height, as Astryx's `height="fill"`.
  fillViewport: { minHeight: "100dvh" },
  // Astryx's `rtlStyles.mirror`, which its package does not export alone.
  mirror: { transform: { default: null, ':is([dir="rtl"] *)': "scaleX(-1)" } },
  // A vertical rule has no height of its own, and its row centers it.
  breadcrumbRule: { height: 12 },
  attachmentTile: {
    width: 40,
    backgroundColor: colorVars["--color-background-muted"],
    borderRadius: radiusVars["--radius-element"],
  },
});

const STATUSES = [
  { value: "todo", label: "To Do", dot: "neutral" },
  { value: "in_progress", label: "In Progress", dot: "accent" },
  { value: "in_review", label: "In Review", dot: "warning" },
  { value: "done", label: "Done", dot: "success" },
] as const;

const ASSIGNEES = [
  { value: "priya-shah", label: "Priya Shah" },
  { value: "marcus-chen", label: "Marcus Chen" },
  { value: "sofia-alvarez", label: "Sofia Alvarez" },
] as const;

const PRIORITIES = [
  { value: "high", label: "High", badge: "red" },
  { value: "mid", label: "Mid", badge: "orange" },
  { value: "low", label: "Low", badge: "yellow" },
  { value: "none", label: "None", badge: "neutral" },
] as const;

const LABELS = [
  { value: "onboarding", label: "Onboarding", color: "purple" },
  { value: "q1-goal", label: "Q1 goal", color: "blue" },
  { value: "growth", label: "Growth", color: "green" },
] as const;

const itemsOf = (
  options: readonly { readonly value: string; readonly label: string }[],
) => options.map(({ value, label }) => ({ value, label }));

const STATUS_ITEMS = itemsOf(STATUSES);
const ASSIGNEE_ITEMS = itemsOf(ASSIGNEES);
const PRIORITY_ITEMS = itemsOf(PRIORITIES);
const LABEL_ITEMS = itemsOf(LABELS);

const optionFor = <T extends { readonly value: string }>(
  options: readonly T[] & { readonly 0: T },
  value: string,
): T => options.find((option) => option.value === value) ?? options[0];

const SUBTASKS = [
  {
    id: "1",
    title: "Audit current onboarding flow and note friction points",
    assignee: "Priya Shah",
    due: "2026-03-04",
  },
  {
    id: "2",
    title: "Interview five recent sign-ups about their first-run experience",
    assignee: "Marcus Chen",
    due: "2026-03-06",
  },
  {
    id: "3",
    title: "Draft revised welcome sequence with three variants",
    assignee: "Priya Shah",
    due: "2026-03-11",
  },
  {
    id: "4",
    title: "Review copy with content design and legal",
    assignee: "Sofia Alvarez",
    due: "2026-03-13",
  },
  {
    id: "5",
    title: "Ship variant A to 10% of new accounts and measure activation",
    assignee: "Marcus Chen",
    due: "2026-03-18",
  },
];

const ATTACHMENTS = [
  {
    id: "audit-notes",
    icon: LinkGlyph,
    title: "Onboarding audit notes",
    subtitle: "docs.example.com",
    href: "#",
  },
  {
    id: "funnel-dashboard",
    icon: LinkGlyph,
    title: "Sign-up funnel dashboard",
    subtitle: "analytics.example.com",
    href: "#",
  },
  {
    id: "welcome-screen",
    icon: ImageGlyph,
    title: "welcome-screen-v3.png",
    subtitle: "1.4 MB · Added 2 days ago",
    href: "#",
  },
  {
    id: "transcripts",
    icon: FileText,
    title: "Interview transcripts.pdf",
    subtitle: "820 KB · Added 3 days ago",
    href: "#",
  },
];

const HEADER_ACTIONS = [
  { label: "Watch", icon: Eye },
  { label: "Share", icon: Share2 },
  { label: "Notify", icon: Bell },
];

const WATCHERS = [
  "Priya Shah",
  "Marcus Chen",
  "Sofia Alvarez",
  "Jordan Blake",
  "Lin Wei",
  "Aisha Okafor",
];

const LINKED_ITEMS = [
  { id: "PLT-238", title: "Track activation rate by acquisition channel" },
  { id: "PLT-241", title: "Welcome email A/B test — copy variants" },
];

const ACTIVITY = [
  {
    id: "1",
    kind: "event",
    author: "Sofia Alvarez",
    time: "2026-03-02T14:12:00Z",
    body: "created this task",
  },
  {
    id: "2",
    kind: "comment",
    author: "Priya Shah",
    time: "2026-03-03T09:41:00Z",
    body: "Finished the audit — three biggest friction points are the account form length, the empty first-run dashboard, and the tour tooltip cluster on step two. Full notes in the linked doc.",
  },
  {
    id: "3",
    kind: "event",
    author: "Marcus Chen",
    time: "2026-03-03T15:20:00Z",
    body: "changed status from To Do to In Progress",
  },
  {
    id: "4",
    kind: "comment",
    author: "Marcus Chen",
    time: "2026-03-04T10:05:00Z",
    body: "Interviews wrapped. A consistent theme: people expect a personalized starting workspace and get an empty one. Suggest we scope a template step into variant A.",
  },
  {
    id: "5",
    kind: "event",
    author: "Sofia Alvarez",
    time: "2026-03-04T16:48:00Z",
    body: "assigned this task to Priya Shah",
  },
] as const;

const FieldName = Schema.Literals(["status", "priority", "assignee"]);

const Model = Schema.Struct({
  // Narrow first, as Astryx's `useMediaQuery(…, true)`: the server render
  // reads well at every width, and the browser then reports its own.
  isNarrow: Schema.Boolean,
  isPhone: Schema.Boolean,
  isDetailsOpen: Schema.Boolean,
  fields: Schema.Struct({
    status: Schema.String,
    priority: Schema.String,
    assignee: Schema.String,
  }),
  labels: Schema.Array(Schema.String),
  doneSubtasks: Schema.Array(Schema.String),
  openMenu: Schema.NullOr(Schema.String),
  deletion: Schema.Struct({ open: Schema.Boolean, attachment: Schema.String }),
  comment: Schema.String,
});
type Model = typeof Model.Type;

const Message = UiSchema.TaggedEnum({
  ChangedNarrow: { isNarrow: Schema.Boolean },
  ChangedPhone: { isPhone: Schema.Boolean },
  PressedDetailsToggle: {},
  PickedField: { field: FieldName, value: Schema.String },
  PickedLabels: { labels: Schema.Array(Schema.String) },
  UpdatedSubtasks: { done: Schema.Array(Schema.String) },
  RequestedMenu: { attachment: Schema.NullOr(Schema.String) },
  RequestedDeletion: { attachment: Schema.String },
  DismissedDeletion: {},
  ConfirmedDeletion: {},
  PressedAddComment: {},
  UpdatedComment: { comment: Schema.String },
  PressedComment: {},
  PressedDemoAction: { uniqueID: Schema.String, body: Schema.String },
});
type Message = typeof Message.Type;
type H = Html.H<Message>;
type Input = View.Input<Message>;

const CommentField = Html.ref("WorkItemDetail.CommentField", "textarea");

const fill = (h: H, ...children: Input[]) =>
  VStack(h, { gap: 0, xstyle: stackItem({ size: "fill" }) }).children(
    ...children,
  );

const sectionHeader = (h: H, title: string, level: 2 | 3, action?: Input) =>
  HStack(h, {
    gap: 2,
    vAlign: "center",
    hAlign: "between",
    wrap: "wrap",
  }).children(Heading(h, { level }).children(title), action);

const statusLabel = (h: H, value: string) => {
  const { label, dot } = optionFor(STATUSES, value);
  return HStack(h, { gap: 2, vAlign: "center" }).children(
    StatusDot(h, { variant: dot, label }),
    Text(h, { type: "body" }).children(label),
  );
};

const priorityBadge = (h: H, value: string) => {
  const { label, badge } = optionFor(PRIORITIES, value);
  return Badge(h, { variant: badge, label });
};

const person = (h: H, key: string, name: string) =>
  HStack(h, { gap: 2, vAlign: "center" }).children(
    Avatar(h, { key, name, size: "xsm" }),
    Text(h, { type: "body" }).children(name),
  );

const pageHeader = (h: H, model: Model) => {
  const { fields } = model;
  const rule = () =>
    Divider(h, { orientation: "vertical", xstyle: styles.breadcrumbRule });
  const crumb = (text: string) =>
    Text(h, { type: "supporting", color: "secondary" }).children(text);
  const pick = (field: typeof FieldName.Type) => ({
    Picked: ({ value }: { readonly value: unknown }) =>
      typeof value === "string"
        ? Message.PickedField({ field, value })
        : undefined,
  });
  return LayoutHeader(
    h,
    { padding: 6, hasDivider: true },
    VStack(h, { gap: 4 }).children(
      HStack(h, { gap: 4, vAlign: "start", hAlign: "between" }).children(
        VStack(h, { gap: 2 }).children(
          HStack(h, { gap: 4, vAlign: "center", wrap: "wrap" }).children(
            Link(
              h,
              { href: "#", type: "supporting", color: "secondary" },
              HStack(h, { as: "span", gap: 1, vAlign: "center" }).children(
                Icon(h, {
                  icon: ArrowLeft,
                  size: "sm",
                  color: "inherit",
                  xstyle: styles.mirror,
                }),
                "All Tasks",
              ),
            ),
            rule(),
            crumb("PLT-247"),
            rule(),
            crumb("Platform / Onboarding"),
          ),
          Heading(h, { level: 1, maxLines: 2 }).children(
            "Refresh onboarding flow for workspaces",
          ),
        ),
        !model.isNarrow &&
          HStack(h, { gap: 1 }).children(
            HEADER_ACTIONS.map(({ label, icon }) =>
              IconButton(h, {
                label,
                variant: "secondary",
                icon: Icon(h, { icon, size: "sm" }),
                onPress: Message.PressedDemoAction({
                  uniqueID: `header-${label}`,
                  body: `Demo: ${label} would happen here`,
                }),
              }),
            ),
            Button(h, {
              label: model.isDetailsOpen ? "Hide details" : "Show details",
              variant: "secondary",
              icon: Icon(h, { icon: Columns3, size: "sm" }),
              onPress: Message.PressedDetailsToggle(),
            }),
          ),
      ),
      HStack(h, { gap: 1, vAlign: "center", wrap: "wrap" }).children(
        Selector(h, {
          key: "status",
          label: "Status",
          isLabelHidden: true,
          props: { items: STATUS_ITEMS, value: fields.status },
          renderValue: ({ value }) => statusLabel(h, value),
          renderOption: ({ value }) => statusLabel(h, value),
          onEmit: pick("status"),
        }),
        Selector(h, {
          key: "priority",
          label: "Priority",
          isLabelHidden: true,
          props: { items: PRIORITY_ITEMS, value: fields.priority },
          renderValue: ({ value }) => priorityBadge(h, value),
          renderOption: ({ value }) => priorityBadge(h, value),
          onEmit: pick("priority"),
        }),
        Selector(h, {
          key: "assignee",
          label: "Assignee",
          isLabelHidden: true,
          props: { items: ASSIGNEE_ITEMS, value: fields.assignee },
          renderValue: ({ label }) => person(h, "picked", label),
          renderOption: ({ value, label }) => person(h, value, label),
          onEmit: pick("assignee"),
        }),
        Tokenizer(h, {
          key: "labels",
          label: "Labels",
          isLabelHidden: true,
          props: { items: LABEL_ITEMS, value: model.labels },
          renderToken: ({ value }, token) =>
            Token(h, { ...token, color: optionFor(LABELS, value).color }),
          onEmit: {
            Picked: ({ value }) =>
              Message.PickedLabels({ labels: [value ?? []].flat() }),
            RequestedInputValue: () => undefined,
          },
        }),
      ),
    ),
  );
};

const descriptionSection = (h: H) =>
  Section(
    h,
    { padding: 6 },
    VStack(h, { gap: 4 }).children(
      sectionHeader(h, "Description", 2),
      VStack(h, { gap: 2 }).children(
        Text(h, { type: "body" }).children(
          "Reduce the drop-off between account creation and first meaningful action in a new workspace. Recent cohorts activate at 42 percent by day seven, and interview evidence points to an empty starting state and a long welcome sequence as the two largest contributors.",
        ),
        Text(h, { type: "body" }).children(
          "Ship a revised flow that shortens the sequence, seeds every new workspace with a sample project, and measures activation as the percentage of workspaces that reach three completed actions in the first three days.",
        ),
      ),
      VStack(h, { gap: 2 }).children(
        Heading(h, { level: 4, accessibilityLevel: 3 }).children(
          "Success criteria",
        ),
        // A node label wraps on a narrow screen; a string is cut to one line.
        List(
          h,
          { listStyle: "disc", density: "compact" },
          [
            "Day-seven activation rises from 42 to 55 percent for new workspaces in the variant.",
            "Median time to first completed action drops below eight minutes.",
            "No regression in day-thirty retention.",
          ].map((criterion) => ({ label: h.span.children(criterion) })),
        ),
      ),
    ),
  );

const subtasksSection = (h: H, { doneSubtasks, isPhone }: Model) => {
  const done = doneSubtasks.length;
  return Section(
    h,
    { padding: 6 },
    VStack(h, { gap: 4 }).children(
      sectionHeader(
        h,
        "Subtasks",
        2,
        Button(h, {
          label: "Add subtask",
          onPress: Message.PressedDemoAction({
            uniqueID: "add-subtask",
            body: "Demo: a new subtask would be added here",
          }),
        }),
      ),
      HStack(h, { gap: 3, vAlign: "center" }).children(
        Text(h, { type: "supporting", color: "secondary" }).children(
          `${String(done)} of ${String(SUBTASKS.length)} complete`,
        ),
        fill(
          h,
          ProgressBar(h, {
            label: "Subtask progress",
            isLabelHidden: true,
            variant: "success",
            props: { value: (done / SUBTASKS.length) * 100 },
          }),
        ),
      ),
      CheckboxList(
        h,
        {
          key: "subtasks",
          label: "Subtasks",
          isLabelHidden: true,
          props: { value: doneSubtasks },
          onEmit: {
            Updated: ({ value }) => Message.UpdatedSubtasks({ done: value }),
          },
        },
        SUBTASKS.map(({ id, title, assignee, due }) => {
          const dueAndAssignee = HStack(h, {
            gap: 2,
            vAlign: "center",
          }).children(
            Timestamp(h, {
              key: `due-${id}`,
              value: due,
              format: "date",
              timezoneID: "UTC",
              type: "supporting",
              color: "secondary",
            }),
            Avatar(h, { key: `assignee-${id}`, name: assignee, size: "sm" }),
          );
          return {
            value: id,
            label: h.span.children(title),
            align: isPhone ? "first-line" : undefined,
            description: isPhone ? dueAndAssignee : undefined,
            endContent: isPhone ? undefined : dueAndAssignee,
          };
        }),
      ),
    ),
  );
};

const deletionDialog = (h: H, { open, attachment }: Model["deletion"]) =>
  AlertDialog(
    h,
    {
      props: { open },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => Message.DismissedDeletion(),
        Settled: () => undefined,
      },
    },
    (dialog) =>
      Layout(h, {
        header: DialogHeader(h, dialog, { title: `Delete ${attachment}?` }),
        content: LayoutContent(h).children("This demo won't delete anything."),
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
              label: "Delete",
              variant: "destructive",
              onPress: Message.ConfirmedDeletion(),
            }),
          ),
        ),
      }),
  );

const attachmentsSection = (h: H, model: Model) =>
  Section(
    h,
    { padding: 6 },
    VStack(h, { gap: 4 }).children(
      sectionHeader(
        h,
        "Attachments",
        2,
        Button(h, {
          label: "Add attachment",
          onPress: Message.PressedDemoAction({
            uniqueID: "add-attachment",
            body: "Demo: a file picker would open here",
          }),
        }),
      ),
      VStack(h, { gap: 1 }).children(
        ATTACHMENTS.map(({ id, icon, title, subtitle, href }) =>
          ClickableCard(
            h,
            { label: `Open ${title}`, href, padding: 3 },
            HStack(h, { gap: 4, vAlign: "center" }).children(
              AspectRatio(
                h,
                { ratio: 1, fit: "center", xstyle: styles.attachmentTile },
                Icon(h, { icon, size: "lg", color: "secondary" }),
              ),
              fill(
                h,
                Text(h, { type: "body", weight: "semibold" }).children(title),
                Text(h, { type: "supporting", color: "secondary" }).children(
                  subtitle,
                ),
              ),
              MoreMenu(h, {
                key: id,
                label: `Actions for ${title}`,
                props: {
                  open: model.openMenu === id,
                  items: [
                    { value: "edit", label: "Edit" },
                    { value: "delete", label: "Delete" },
                  ],
                },
                items: [
                  { value: "edit", icon: Pencil },
                  { value: "delete", icon: Trash, variant: "destructive" },
                ],
                onEmit: {
                  RequestedOpen: () =>
                    Message.RequestedMenu({ attachment: id }),
                  RequestedClose: () =>
                    Message.RequestedMenu({ attachment: null }),
                  Picked: ({ value }) =>
                    value === "delete"
                      ? Message.RequestedDeletion({ attachment: title })
                      : Message.PressedDemoAction({
                          uniqueID: `edit-${id}`,
                          body: `Demo: ${title} would open for editing here`,
                        }),
                  Highlighted: () => undefined,
                  RequestedQuery: () => undefined,
                  Settled: () => undefined,
                },
              }),
            ),
          ),
        ),
      ),
    ),
  );

const activityEntry = (
  h: H,
  { id, kind, author, time, body }: (typeof ACTIVITY)[number],
) =>
  HStack(h, { gap: 3, vAlign: "start" }).children(
    Avatar(h, { key: `activity-${id}`, name: author, size: "sm" }),
    VStack(h, { gap: 1, xstyle: stackItem({ size: "fill" }) }).children(
      HStack(h, { gap: 2, vAlign: "center" }).children(
        Text(h, { type: "body", weight: "semibold" }).children(author),
        kind === "event" &&
          Text(h, { type: "supporting", color: "secondary" }).children(body),
        fill(h),
        Timestamp(h, {
          key: `time-${id}`,
          value: time,
          format: "relative",
          type: "supporting",
          color: "secondary",
        }),
      ),
      kind === "comment" &&
        Card(h, { variant: "muted", padding: 3 }).children(
          Text(h, { type: "body" }).children(body),
        ),
      kind === "comment" && Link(h, { href: "#", color: "secondary" }, "Reply"),
    ),
  );

const activitySection = (h: H, { comment }: Model) =>
  Section(
    h,
    { padding: 6 },
    VStack(h, { gap: 10 }).children(
      sectionHeader(
        h,
        "Comments and activity",
        2,
        Button(h, {
          label: "Add comment",
          onPress: Message.PressedAddComment(),
        }),
      ),
      VStack(h, { gap: 6 }).children(
        ACTIVITY.map((entry) => activityEntry(h, entry)),
      ),
      VStack(h, { gap: 2, hAlign: "stretch" }).children(
        TextArea(h, {
          key: "comment",
          label: "Add a comment",
          isLabelHidden: true,
          width: "100%",
          placeholder: "Write a comment…",
          rows: 5,
          element: h.textarea.ref(CommentField),
          props: { value: comment },
          onUpdate: ({ value }) => Message.UpdatedComment({ comment: value }),
        }),
        HStack(h, { gap: 2, hAlign: "end" }).children(
          Button(h, {
            label: "Cancel",
            variant: "ghost",
            onPress: Message.UpdatedComment({ comment: "" }),
          }),
          Button(h, {
            label: "Comment",
            variant: "primary",
            props: {
              disabled: comment.trim() === "",
              focusableWhenDisabled: true,
            },
            onPress: Message.PressedComment(),
          }),
        ),
      ),
    ),
  );

const detailsPanel = (h: H, { fields, labels }: Model) => {
  const date = (key: string, value: string) =>
    Timestamp(h, {
      key,
      value,
      format: "date",
      timezoneID: "UTC",
      type: "body",
      color: "primary",
    });
  const text = (value: string) => Text(h, { type: "body" }).children(value);
  return VStack(h, { gap: 10 }).children(
    VStack(h, { gap: 4 }).children(
      sectionHeader(h, "Details", 3),
      MetadataList(h, {}, [
        { label: "Status", children: statusLabel(h, fields.status) },
        { label: "Priority", children: priorityBadge(h, fields.priority) },
        {
          label: "Assignee",
          children: person(
            h,
            "assignee",
            optionFor(ASSIGNEES, fields.assignee).label,
          ),
        },
        { label: "Reporter", children: person(h, "reporter", "Sofia Alvarez") },
        { label: "Start date", children: date("start-date", "2026-03-02") },
        { label: "Due date", children: date("due-date", "2026-03-18") },
        { label: "Sprint", children: text("Sprint 24 · Mar 2 – Mar 15") },
        {
          label: "Parent",
          children: Link(h, { href: "#" }, "PLT-192 · Activation initiative"),
        },
        {
          label: "Labels",
          children: HStack(h, { gap: 1, wrap: "wrap" }).children(
            labels.map((value) => {
              const { label, color } = optionFor(LABELS, value);
              return Token(h, { label, color, size: "sm" });
            }),
          ),
        },
        { label: "Team", children: text("Platform · Growth pod") },
      ]),
    ),
    VStack(h, { gap: 4 }).children(
      sectionHeader(h, "Watchers", 3),
      AvatarGroup(h, { size: "md" }, (avatarGroup) =>
        WATCHERS.map((name) =>
          Avatar(h, { key: `watcher-${name}`, name, avatarGroup }),
        ),
      ).attr("aria-label", "Watchers"),
    ),
    VStack(h, { gap: 4 }).children(
      sectionHeader(h, "Linked items", 3),
      VStack(h, { gap: 1 }).children(
        LINKED_ITEMS.map(({ id, title }) =>
          ClickableCard(
            h,
            { label: `Open ${id}: ${title}`, href: "#", padding: 3 },
            VStack(h, { gap: 0 }).children(
              Text(h, { type: "supporting", color: "secondary" }).children(id),
              Text(h, { type: "body", weight: "semibold" }).children(title),
            ),
          ),
        ),
      ),
    ),
  );
};

export const WorkItemDetail = Html.component({
  name: "WorkItemDetail",
  model: Model,
  message: Message,
}).make({
  init: () => ({
    isNarrow: true,
    isPhone: true,
    isDetailsOpen: true,
    fields: { status: "in_progress", priority: "high", assignee: "priya-shah" },
    labels: LABELS.map(({ value }) => value),
    doneSubtasks: ["1", "2"],
    openMenu: null,
    deletion: { open: false, attachment: "" },
    comment: "",
  }),
  update: {
    ChangedNarrow: ($, { isNarrow }) => $.evolve({ isNarrow }),
    ChangedPhone: ($, { isPhone }) => $.evolve({ isPhone }),
    PressedDetailsToggle: ($) =>
      $.evolve({ isDetailsOpen: !$.model.isDetailsOpen }),
    PickedField: ($, { field, value }) =>
      $.evolve({ fields: { ...$.model.fields, [field]: value } }),
    PickedLabels: ($, { labels }) => $.evolve({ labels: () => labels }),
    UpdatedSubtasks: ($, { done }) => $.evolve({ doneSubtasks: () => done }),
    RequestedMenu: ($, { attachment }) => $.evolve({ openMenu: attachment }),
    RequestedDeletion: ($, { attachment }) =>
      $.evolve({ deletion: { open: true, attachment } }),
    DismissedDeletion: ($) =>
      $.evolve({ deletion: { ...$.model.deletion, open: false } }),
    // Demo only: replace this toast with the call that performs the action.
    ConfirmedDeletion: ($) => {
      const { attachment } = $.model.deletion;
      return $.evolve({ deletion: { open: false, attachment } }).send(
        ToastProvider,
        showToast({
          body: `Demo: ${attachment} would be deleted here`,
          uniqueID: `delete-${attachment}`,
        }),
      );
    },
    PressedAddComment: ($) =>
      $.run(
        HtmlCommand.scrollIntoView(CommentField, () => Component.noop, {
          behavior: "smooth",
          block: "center",
        }),
      ).run(
        HtmlCommand.focus(CommentField, () => Component.noop, {
          preventScroll: true,
        }),
      ),
    UpdatedComment: ($, { comment }) => $.evolve({ comment }),
    // Demo only: replace this toast with the call that posts the comment.
    PressedComment: ($) =>
      $.evolve({ comment: "" }).send(
        ToastProvider,
        showToast({
          body: "Demo: the comment would be posted here",
          uniqueID: "comment",
        }),
      ),
    // Demo only: replace this toast with the call that performs the action.
    PressedDemoAction: ($, { uniqueID, body }) =>
      $.send(ToastProvider, showToast({ body, uniqueID })),
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(NARROW_QUERY, (isNarrow) =>
      Message.ChangedNarrow({ isNarrow }),
    ),
    HtmlSubscription.onMediaQuery(PHONE_QUERY, (isPhone) =>
      Message.ChangedPhone({ isPhone }),
    ),
  ],
  view: (h, model) =>
    Layout(h, {
      height: "fill",
      xstyle: styles.fillViewport,
      contentWidth: 1260,
      header: pageHeader(h, model),
      content: LayoutContent(h, { padding: 6, role: "main" }).children(
        VStack(h, { gap: 6 }).children(
          descriptionSection(h),
          Divider(h),
          subtasksSection(h, model),
          Divider(h),
          attachmentsSection(h, model),
          Divider(h),
          activitySection(h, model),
          model.isNarrow && [
            Divider(h),
            Heading(h, { level: 2 }).children("Task details"),
            detailsPanel(h, model),
          ],
        ),
        deletionDialog(h, model.deletion),
      ),
      end:
        !model.isNarrow && model.isDetailsOpen
          ? LayoutPanel(h, {
              width: 340,
              padding: 6,
              role: "complementary",
              hasDivider: true,
            }).children(detailsPanel(h, model))
          : undefined,
    }),
});
