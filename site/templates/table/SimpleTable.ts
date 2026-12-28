import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { Avatar } from "astryx-effect/Avatar.ts";
import { Button } from "astryx-effect/Button.ts";
import { CopyCode } from "astryx-effect/CodeBlock.ts";
import { AlertDialog } from "astryx-effect/Dialog.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
} from "astryx-effect/Layout.ts";
import { MoreMenu } from "astryx-effect/MoreMenu.ts";
import { StatusDot, type StatusDotVariant } from "astryx-effect/StatusDot.ts";
import {
  pixel,
  proportional,
  sortTableData,
  Table,
  type TableColumn,
  type TableSortComparator,
} from "astryx-effect/Table.ts";
import { TableSelectionToolbar } from "astryx-effect/TableSelectionToolbar.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Ban as BanSvg,
  Copy as CopySvg,
  Download as DownloadSvg,
  Mail as MailSvg,
  Pencil as PencilSvg,
  Trash2 as Trash2Svg,
  UserPlus as UserPlusSvg,
} from "lucide-static";

const Ban = svg(BanSvg);
const Copy = svg(CopySvg);
const Download = svg(DownloadSvg);
const Mail = svg(MailSvg);
const Pencil = svg(PencilSvg);
const Trash2 = svg(Trash2Svg);
const UserPlus = svg(UserPlusSvg);

const MemberRole = Schema.Literals(["owner", "admin", "editor", "viewer"]);
type MemberRole = typeof MemberRole.Type;

const MemberStatus = Schema.Literals(["active", "invited", "suspended"]);
type MemberStatus = typeof MemberStatus.Type;

const Member = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  email: Schema.String,
  role: MemberRole,
  team: Schema.String,
  status: MemberStatus,
  lastActive: Schema.String,
  lastActiveISO: Schema.String,
});
type Member = typeof Member.Type;

const ROLE_LABEL: Record<MemberRole, string> = {
  owner: "Owner",
  admin: "Admin",
  editor: "Editor",
  viewer: "Viewer",
};

/** By how much access each grants, which is how roles sort. */
const ROLE_ORDER: readonly MemberRole[] = [
  "owner",
  "admin",
  "editor",
  "viewer",
];

const STATUS_LABEL: Record<MemberStatus, string> = {
  active: "Active",
  invited: "Invited",
  suspended: "Suspended",
};

const STATUS_DOT_VARIANT: Record<MemberStatus, StatusDotVariant> = {
  active: "success",
  invited: "warning",
  suspended: "neutral",
};

const STATUS_ORDER: readonly MemberStatus[] = [
  "active",
  "invited",
  "suspended",
];

const MEMBERS: readonly Member[] = [
  {
    id: "1",
    name: "Olivia Martin",
    email: "olivia.martin@example.com",
    role: "owner",
    team: "Leadership",
    status: "active",
    lastActive: "Today",
    lastActiveISO: "2025-07-08",
  },
  {
    id: "2",
    name: "Jackson Lee",
    email: "jackson.lee@example.com",
    role: "admin",
    team: "Platform",
    status: "active",
    lastActive: "Today",
    lastActiveISO: "2025-07-08",
  },
  {
    id: "3",
    name: "Isabella Nguyen",
    email: "isabella.nguyen@example.com",
    role: "editor",
    team: "Design",
    status: "active",
    lastActive: "Yesterday",
    lastActiveISO: "2025-07-07",
  },
  {
    id: "4",
    name: "William Kim",
    email: "william.kim@example.com",
    role: "editor",
    team: "Platform",
    status: "active",
    lastActive: "Jul 5",
    lastActiveISO: "2025-07-05",
  },
  {
    id: "5",
    name: "Sofia Davis",
    email: "sofia.davis@example.com",
    role: "viewer",
    team: "Marketing",
    status: "invited",
    lastActive: "Never",
    lastActiveISO: "",
  },
  {
    id: "6",
    name: "Mia Wilson",
    email: "mia.wilson@example.com",
    role: "admin",
    team: "Design",
    status: "active",
    lastActive: "Jul 6",
    lastActiveISO: "2025-07-06",
  },
  {
    id: "7",
    name: "Lucas Brown",
    email: "lucas.brown@example.com",
    role: "editor",
    team: "Mobile",
    status: "suspended",
    lastActive: "Jun 2",
    lastActiveISO: "2025-06-02",
  },
  {
    id: "8",
    name: "Ethan Jones",
    email: "ethan.jones@example.com",
    role: "editor",
    team: "Mobile",
    status: "active",
    lastActive: "Jul 3",
    lastActiveISO: "2025-07-03",
  },
  {
    id: "9",
    name: "Ava Taylor",
    email: "ava.taylor@example.com",
    role: "viewer",
    team: "Finance",
    status: "active",
    lastActive: "Jun 28",
    lastActiveISO: "2025-06-28",
  },
  {
    id: "10",
    name: "Noah Garcia",
    email: "noah.garcia@example.com",
    role: "editor",
    team: "Platform",
    status: "active",
    lastActive: "Today",
    lastActiveISO: "2025-07-08",
  },
  {
    id: "11",
    name: "Emma Rodriguez",
    email: "emma.rodriguez@example.com",
    role: "viewer",
    team: "Support",
    status: "invited",
    lastActive: "Never",
    lastActiveISO: "",
  },
  {
    id: "12",
    name: "Liam Patel",
    email: "liam.patel@example.com",
    role: "admin",
    team: "Security",
    status: "active",
    lastActive: "Yesterday",
    lastActiveISO: "2025-07-07",
  },
  {
    id: "13",
    name: "Charlotte Chen",
    email: "charlotte.chen@example.com",
    role: "editor",
    team: "Marketing",
    status: "active",
    lastActive: "Jul 1",
    lastActiveISO: "2025-07-01",
  },
  {
    id: "14",
    name: "James Okafor",
    email: "james.okafor@example.com",
    role: "viewer",
    team: "Finance",
    status: "suspended",
    lastActive: "May 19",
    lastActiveISO: "2025-05-19",
  },
  {
    id: "15",
    name: "Amelia Novak",
    email: "amelia.novak@example.com",
    role: "editor",
    team: "Support",
    status: "active",
    lastActive: "Jul 4",
    lastActiveISO: "2025-07-04",
  },
  {
    id: "16",
    name: "Henry Silva",
    email: "henry.silva@example.com",
    role: "viewer",
    team: "Security",
    status: "active",
    lastActive: "Jun 30",
    lastActiveISO: "2025-06-30",
  },
];

/**
 * For the columns whose shown value sorts wrong as text. Each orders
 * ascending; the table flips it for descending.
 */
const COMPARATORS: Readonly<Record<string, TableSortComparator<Member>>> = {
  role: (a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role),
  status: (a, b) =>
    STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status),
  lastActive: (a, b) => a.lastActiveISO.localeCompare(b.lastActiveISO),
};

const pluralize = (count: number, noun: string) =>
  `${String(count)} ${noun}${count === 1 ? "" : "s"}`;

const SortEntry = Schema.Struct({
  sortKey: Schema.String,
  direction: Schema.Literals(["ascending", "descending"]),
});

const MemberAction = Schema.Literals([
  "edit",
  "copy",
  "resend",
  "suspend",
  "remove",
]);

const BULK_MENU = "bulk";

const SimpleTableModel = Schema.Struct({
  members: Schema.Array(Member),
  sort: Schema.Array(SortEntry),
  selectedKeys: Schema.Array(Schema.String),
  /** The open menu: a member's `id`, or `BULK_MENU`. */
  openMenu: Schema.NullOr(Schema.String),
  isRoleMenuOpen: Schema.Boolean,
  isRemovalOpen: Schema.Boolean,
  /** What the confirm asks about, kept while it closes so its title stays. */
  removal: Schema.Struct({
    ids: Schema.Array(Schema.String),
    title: Schema.String,
  }),
});
type SimpleTableModel = typeof SimpleTableModel.Type;

const SimpleTableMessage = UiSchema.TaggedEnum({
  PressedInvite: {},
  ChangedSort: { sort: Schema.Array(SortEntry) },
  ChangedSelection: { selectedKeys: Schema.Array(Schema.String) },
  ClearedSelection: {},
  RequestedMenu: { menu: Schema.String, open: Schema.Boolean },
  RequestedRoleMenu: { open: Schema.Boolean },
  PickedMemberAction: { member: Member, action: MemberAction },
  CopiedEmail: { member: Member, isCopied: Schema.Boolean },
  PickedRole: { role: MemberRole },
  PickedExport: {},
  PressedRemoveSelected: {},
  ClosedRemoval: {},
  ConfirmedRemoval: {},
});

const PageHeading = Html.ref("SimpleTable.PageHeading", "h1");
const MemberMenu = Html.ref("SimpleTable.MemberMenu", "button");

const focusHeading = HtmlCommand.focus(PageHeading, () => Component.noop);

const sortedMembers = ({ members, sort }: SimpleTableModel) =>
  sortTableData(members, sort, COMPARATORS);

const updateMembers = (
  ids: readonly string[],
  patch: Partial<Pick<Member, "role" | "status">>,
) => ({
  members: (members: readonly Member[]) =>
    members.map((member) =>
      ids.includes(member.id) ? { ...member, ...patch } : member,
    ),
});

const askRemoval = (
  members: readonly Member[],
  ids: readonly string[],
): Pick<SimpleTableModel, "isRemovalOpen" | "removal"> => {
  const first = members.find(({ id }) => ids.includes(id));
  return {
    isRemovalOpen: true,
    removal: {
      ids,
      title:
        ids.length === 1
          ? `Remove ${first?.name ?? "member"}?`
          : `Remove ${pluralize(ids.length, "member")}?`,
    },
  };
};

const styles = stylex.create({
  // Focus lands here after a press removes the control pressed. It is no tab
  // stop, so it draws no ring.
  focusTarget: { outlineStyle: "none" },
});

export const SimpleTable = Html.component({
  name: "SimpleTable",
  model: SimpleTableModel,
  message: SimpleTableMessage,
}).make({
  init: () => ({
    members: MEMBERS,
    sort: [{ sortKey: "name", direction: "ascending" as const }],
    selectedKeys: [],
    openMenu: null,
    isRoleMenuOpen: false,
    isRemovalOpen: false,
    removal: { ids: [], title: "" },
  }),
  update: {
    // Demo only: replace this toast with the invite flow.
    PressedInvite: ($) =>
      $.send(
        ToastProvider,
        showToast({
          body: "Demo: the invite form would open here",
          uniqueID: "invite-member",
        }),
      ),
    ChangedSort: ($, { sort }) => $.evolve({ sort: () => sort }),
    ChangedSelection: ($, { selectedKeys }) =>
      $.evolve({ selectedKeys: () => selectedKeys }),
    ClearedSelection: ($) =>
      $.evolve({ selectedKeys: () => [] }).run(focusHeading),
    RequestedMenu: ($, { menu, open }) =>
      $.evolve({
        openMenu: (current) =>
          open ? menu : current === menu ? null : current,
      }),
    RequestedRoleMenu: ($, { open }) => $.evolve({ isRoleMenuOpen: open }),
    PickedMemberAction: ($, { member, action }) => {
      switch (action) {
        case "edit": {
          // Demo only: replace this toast with the call that performs the action.
          return $.send(
            ToastProvider,
            showToast({
              body: `Demo: editing ${member.name} would open here`,
              uniqueID: `edit-${member.id}`,
            }),
          );
        }
        case "copy": {
          return $.run(
            CopyCode.make({ code: member.email }).pipe(
              Command.map((status) =>
                status === "idle"
                  ? Component.noop
                  : SimpleTableMessage.CopiedEmail({
                      member,
                      isCopied: status === "copied",
                    }),
              ),
            ),
          );
        }
        case "resend": {
          // Demo only: replace this toast with the call that sends the invite.
          return $.send(
            ToastProvider,
            showToast({
              body: `Demo: the invite would be resent to ${member.email} here`,
              uniqueID: `resend-${member.id}`,
            }),
          );
        }
        case "suspend": {
          return $.evolve(
            updateMembers([member.id], {
              status: member.status === "suspended" ? "active" : "suspended",
            }),
          );
        }
        case "remove": {
          return $.evolve(askRemoval($.model.members, [member.id]));
        }
      }
    },
    CopiedEmail: ($, { member, isCopied }) =>
      $.send(
        ToastProvider,
        showToast({
          body: `${isCopied ? "Copied" : "Could not copy"} ${member.email}`,
          uniqueID: `copy-${member.id}`,
        }),
      ),
    PickedRole: ($, { role }) =>
      $.evolve(updateMembers($.model.selectedKeys, { role })),
    // Demo only: replace this toast with the export call.
    PickedExport: ($) =>
      $.send(
        ToastProvider,
        showToast({
          body: `Demo: ${pluralize($.model.selectedKeys.length, "member")} would be exported here`,
          uniqueID: "export-members",
        }),
      ),
    PressedRemoveSelected: ($) =>
      $.evolve(askRemoval($.model.members, $.model.selectedKeys)),
    ClosedRemoval: ($) => $.evolve({ isRemovalOpen: false }),
    ConfirmedRemoval: ($) => {
      const { ids } = $.model.removal;
      const before = sortedMembers($.model);
      const isKept = ({ id }: Member) => !ids.includes(id);
      const after = before.filter(isKept);
      // The row that takes the first removed one's place, or the last row.
      const nextFocus =
        after[before.findIndex((member) => !isKept(member))] ?? after.at(-1);
      return $.evolve({
        isRemovalOpen: false,
        members: (members) => members.filter(isKept),
        selectedKeys: (keys) => keys.filter((key) => !ids.includes(key)),
      }).run(
        nextFocus === undefined
          ? focusHeading
          : HtmlCommand.focus(
              MemberMenu.at(nextFocus.id),
              () => Component.noop,
            ),
      );
    },
  },
  view: (h, model) => {
    const { selectedKeys } = model;
    const menuEvents = (menu: string) => ({
      RequestedOpen: () =>
        SimpleTableMessage.RequestedMenu({ menu, open: true }),
      RequestedClose: () =>
        SimpleTableMessage.RequestedMenu({ menu, open: false }),
      Highlighted: () => undefined,
      RequestedQuery: () => undefined,
      Settled: () => undefined,
    });

    const memberMenu = (member: Member) =>
      MoreMenu(h, {
        key: member.id,
        label: `Actions for ${member.name}`,
        size: "sm",
        triggerElement: h.button.ref(MemberMenu.at(member.id)),
        props: {
          open: model.openMenu === member.id,
          align: "end",
          items: [
            { value: "edit", label: "Edit member" },
            { value: "copy", label: "Copy email" },
            {
              value: "resend",
              label: "Resend invite",
              disabled: member.status !== "invited",
            },
            {
              value: "suspend",
              label:
                member.status === "suspended"
                  ? "Reactivate member"
                  : "Suspend member",
              disabled: member.status === "invited",
            },
            { value: "remove", label: "Remove member" },
          ],
        },
        items: [
          { value: "edit", icon: Pencil },
          { value: "copy", icon: Copy },
          { value: "resend", icon: Mail },
          { value: "suspend", icon: Ban },
          { type: "divider" },
          { value: "remove", icon: Trash2, variant: "destructive" },
        ],
        onEmit: {
          ...menuEvents(member.id),
          Picked: ({ value }) => {
            const action = MemberAction.literals.find((one) => one === value);
            return (
              action &&
              SimpleTableMessage.PickedMemberAction({ member, action })
            );
          },
        },
      });

    const columns: readonly TableColumn<
      Member,
      typeof SimpleTableMessage.Type
    >[] = [
      {
        key: "name",
        header: "Name",
        width: proportional(1),
        sortable: true,
        renderCell: (member) =>
          HStack(h, { gap: 3, vAlign: "center" }).children(
            Avatar(h, { key: member.id, name: member.name, size: "sm" }),
            Text(h, { type: "body", maxLines: 1 }).children(member.name),
          ),
      },
      {
        key: "email",
        header: "Email",
        width: proportional(1),
        sortable: true,
        renderCell: (member) =>
          Text(h, { type: "body", color: "secondary", maxLines: 1 }).children(
            member.email,
          ),
      },
      {
        key: "role",
        header: "Role",
        width: pixel(112),
        sortable: true,
        renderCell: (member) =>
          Text(h, { type: "body" }).children(ROLE_LABEL[member.role]),
      },
      {
        key: "team",
        header: "Team",
        width: pixel(128),
        sortable: true,
        renderCell: (member) =>
          Text(h, { type: "body", maxLines: 1 }).children(member.team),
      },
      {
        key: "status",
        header: "Status",
        width: pixel(128),
        sortable: true,
        renderCell: (member) =>
          HStack(h, { gap: 2, vAlign: "center" }).children(
            StatusDot(h, {
              variant: STATUS_DOT_VARIANT[member.status],
              label: STATUS_LABEL[member.status],
            }),
            Text(h, { type: "body" }).children(STATUS_LABEL[member.status]),
          ),
      },
      {
        key: "lastActive",
        header: "Last active",
        width: pixel(112),
        sortable: true,
        renderCell: (member) =>
          Text(h, { type: "supporting", color: "secondary" }).children(
            member.lastActive,
          ),
      },
      {
        key: "actions",
        header: VisuallyHidden(h).children("Actions"),
        width: pixel(56),
        renderCell: memberMenu,
      },
    ];

    const selectionToolbar = TableSelectionToolbar(h, {
      selectedKeys,
      onClearSelection: SimpleTableMessage.ClearedSelection(),
      props: { items: [{ value: "remove" }, { value: "more" }] },
      startContent: (toolbar) => [
        Button(h, {
          label: "Remove",
          variant: "ghost",
          size: "sm",
          icon: Icon(h, { icon: Trash2 }),
          element: toolbar.button({
            element: h.button.on(
              "click",
              SimpleTableMessage.PressedRemoveSelected(),
            ),
            value: "remove",
          }),
        }),
        // Secondary bulk actions stay in an overflow menu, so the toolbar fits
        // a phone's width.
        MoreMenu(h, {
          key: BULK_MENU,
          label: "More bulk actions",
          size: "sm",
          triggerElement: toolbar.button({ element: h.button, value: "more" }),
          props: {
            open: model.openMenu === BULK_MENU,
            items: [
              { value: "role", label: "Change role" },
              { value: "export", label: "Export" },
            ],
          },
          items: [
            {
              type: "submenu",
              value: "role",
              props: {
                open: model.isRoleMenuOpen,
                items: ROLE_ORDER.map((role) => ({
                  value: role,
                  label: ROLE_LABEL[role],
                })),
              },
              onEmit: {
                RequestedOpen: () =>
                  SimpleTableMessage.RequestedRoleMenu({ open: true }),
                RequestedClose: () =>
                  SimpleTableMessage.RequestedRoleMenu({ open: false }),
                Picked: ({ value }) => {
                  const role = ROLE_ORDER.find((one) => one === value);
                  return role && SimpleTableMessage.PickedRole({ role });
                },
                Highlighted: () => undefined,
                RequestedQuery: () => undefined,
                Settled: () => undefined,
              },
            },
            { value: "export", icon: Download },
          ],
          onEmit: {
            ...menuEvents(BULK_MENU),
            Picked: ({ value }) =>
              value === "export"
                ? SimpleTableMessage.PickedExport()
                : undefined,
          },
        }),
      ],
    });

    return Layout(h, {
      height: "fill",
      header: LayoutHeader(
        h,
        { hasDivider: true, padding: 4 },
        VStack(h, { gap: 4 }).children(
          HStack(h, { wrap: "wrap", gap: 3, vAlign: "center" }).children(
            Heading(h, {
              level: 1,
              xstyle: [stackItem({ size: "fill" }), styles.focusTarget],
            })
              .ref(PageHeading)
              .attr("tabindex", "-1")
              .children("Members"),
            Button(h, {
              label: "Invite member",
              variant: "primary",
              size: "lg",
              icon: Icon(h, { icon: UserPlus }),
              onPress: SimpleTableMessage.PressedInvite(),
            }),
          ),
          selectionToolbar ??
            Text(h, { type: "supporting", color: "secondary" }).children(
              pluralize(model.members.length, "member"),
            ),
        ),
      ),
      content: LayoutContent(h, { role: "main", padding: 0 }).children(
        Table(h, {
          data: sortedMembers(model),
          columns,
          idKey: "id",
          density: "balanced",
          dividers: "rows",
          textOverflow: "truncate",
          hasHover: true,
          "aria-label": "Members",
          sortable: {
            sort: model.sort,
            onSortChange: (sort) => SimpleTableMessage.ChangedSort({ sort }),
          },
          selection: {
            selectedKeys,
            onSelectionChange: (keys) =>
              SimpleTableMessage.ChangedSelection({ selectedKeys: keys }),
            getRowLabel: (member) => member.name,
          },
        }),
        AlertDialog(
          h,
          {
            props: { open: model.isRemovalOpen },
            onEmit: {
              RequestedOpen: () => undefined,
              RequestedClose: () => SimpleTableMessage.ClosedRemoval(),
              Settled: () => undefined,
            },
          },
          (dialog) =>
            Layout(h, {
              content: LayoutContent(h).children(
                dialog
                  .title(Heading(h, { level: 2 }))
                  .children(model.removal.title),
                dialog
                  .description(
                    Text(h, { as: "p", type: "body", color: "secondary" }),
                  )
                  .children(
                    "They lose access to this workspace right away. You can invite them again later.",
                  ),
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
                    label: "Remove",
                    variant: "destructive",
                    onPress: SimpleTableMessage.ConfirmedRemoval(),
                  }),
                ),
              ),
            }),
        ),
      ),
    });
  },
});
