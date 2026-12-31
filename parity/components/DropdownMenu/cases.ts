import * as Schema from "effect/Schema";

import { fallbackIcons } from "#astryx-effect/fallbackIcons.ts";
import type { IconName } from "#astryx-effect/icons.ts";
import type { Case, CaseState, Node } from "#parity/cases.ts";
import { ACTIONS, MenuGroup, MenuRow, vstack } from "#parity/shared/cases.ts";

/** A row with the props only `DropdownMenu`'s cases draw. */
const DropdownMenuRow = Schema.Struct({
  ...MenuRow.fields,
  icon: Schema.optional(
    Schema.declare(
      (value): value is IconName =>
        typeof value === "string" &&
        (value === "drag" ||
          (Object.hasOwn(fallbackIcons, value) && !value.includes(":"))),
    ),
  ),
  description: Schema.optional(Schema.String),
  href: Schema.optional(Schema.String),
  target: Schema.optional(Schema.Literals(["_blank", "_self"])),
  rel: Schema.optional(Schema.String),
  hasCloseOnSelect: Schema.optional(Schema.Boolean),
});
export type DropdownMenuRow = typeof DropdownMenuRow.Type;
const DropdownMenuSubMenuRow = Schema.Struct({
  type: Schema.Literal("submenu"),
  value: Schema.String,
  label: Schema.String,
  icon: DropdownMenuRow.fields.icon,
  disabled: Schema.optional(Schema.Boolean),
  hasSpinner: Schema.optional(Schema.Boolean),
  items: Schema.Array(DropdownMenuRow),
});
const DropdownMenuCheckboxRow = Schema.Struct({
  type: Schema.Literal("checkbox"),
  ...DropdownMenuRow.fields,
});
const DropdownMenuGroupRows = Schema.Struct({
  type: Schema.Literal("group"),
  title: Schema.optional(Schema.String),
  items: Schema.Array(Schema.Union([DropdownMenuRow, DropdownMenuCheckboxRow])),
});
const DropdownMenuCaseOption = Schema.Union([
  DropdownMenuRow,
  DropdownMenuSubMenuRow,
  DropdownMenuCheckboxRow,
  DropdownMenuGroupRows,
  MenuGroup,
]);
export type DropdownMenuCaseOption = typeof DropdownMenuCaseOption.Type;

/**
 * A menu that hangs off a button, which a case opens with a key. `placement` and `alignment` are Astryx's; the port
 * passes them as the kit's `side` and `align`.
 */
export const DropdownMenuProps = Schema.Struct({
  trigger: Schema.String,
  /** The built-in trigger, labelled `trigger`, in place of the case's own. */
  button: Schema.optional(
    Schema.Struct({
      variant: Schema.optional(Schema.Literals(["secondary", "ghost"])),
      size: Schema.optional(Schema.Literals(["sm", "md", "lg"])),
      icon: Schema.optional(Schema.Literal("moreHorizontal")),
      isIconOnly: Schema.optional(Schema.Boolean),
    }),
  ),
  hasChevron: Schema.optional(Schema.Boolean),
  items: Schema.Array(DropdownMenuCaseOption),
  menuWidth: Schema.optional(Schema.Union([Schema.Number, Schema.String])),
  placement: Schema.optional(
    Schema.Literals(["above", "below", "start", "end"]),
  ),
  alignment: Schema.optional(Schema.Literals(["start", "center", "end"])),
  triggerWidth: Schema.optional(Schema.Number),
  header: Schema.optional(Schema.String),
  footer: Schema.optional(Schema.String),
  filterFieldText: Schema.optional(Schema.String),
});
type DropdownMenuProps = typeof DropdownMenuProps.Type;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly DropdownMenu: {
      readonly props: DropdownMenuProps;
      readonly children: readonly [];
    };
  }
}

const ROOTS = [
  {
    type: "radio-group",
    label: "Root folder",
    items: [
      { value: "stash", label: "stash", checked: true },
      { value: "downloads", label: "downloads", checked: false },
      { value: "notes", label: "notes", checked: false, disabled: true },
    ],
  },
] as const satisfies readonly DropdownMenuCaseOption[];

const ICONS = [
  { value: "search", label: "Search", icon: "search" },
  { value: "copy", label: "Copy", icon: "copy", endContent: "⌘C" },
  { value: "upload", label: "Upload", icon: "upload", disabled: true },
  { type: "divider" },
  {
    value: "trash",
    label: "Move to Trash",
    icon: "close",
    variant: "destructive",
  },
] as const satisfies readonly DropdownMenuCaseOption[];

const DESCRIPTIONS = [
  { value: "rename", label: "Rename", description: "Give the note a new name" },
  {
    value: "export",
    label: "Export",
    icon: "upload",
    description: "Save a copy as Markdown, with its attachments and history",
  },
  {
    value: "trash",
    label: "Move to Trash",
    description: "Kept for 30 days",
    variant: "destructive",
  },
] as const satisfies readonly DropdownMenuCaseOption[];

const LINKS = [
  { value: "docs", label: "Docs", href: "/docs" },
  {
    value: "github",
    label: "GitHub",
    icon: "externalLink",
    href: "https://github.com",
    target: "_blank",
    rel: "external",
  },
  { value: "off", label: "Unavailable", href: "/off", disabled: true },
  { value: "copy", label: "Copy link", hasCloseOnSelect: false },
] as const satisfies readonly DropdownMenuCaseOption[];

const SUBMENUS = [
  {
    type: "submenu",
    value: "role",
    label: "Change role",
    items: [{ value: "admin", label: "Admin" }],
  },
  {
    type: "submenu",
    value: "move",
    label: "Move to",
    icon: "search",
    disabled: true,
    items: [{ value: "inbox", label: "Inbox" }],
  },
  { value: "export", label: "Export", icon: "upload" },
] as const satisfies readonly DropdownMenuCaseOption[];

const CHECKBOXES = [
  { type: "checkbox", value: "grid", label: "Show grid", checked: true },
  {
    type: "checkbox",
    value: "snap",
    label: "Snap to grid",
    icon: "drag",
    endContent: "⇧G",
  },
  {
    type: "checkbox",
    value: "rulers",
    label: "Rulers",
    description: "Along the top and the left",
    checked: true,
    disabled: true,
  },
] as const satisfies readonly DropdownMenuCaseOption[];

const GROUPS = [
  {
    type: "group",
    title: "Version history",
    items: [
      { value: "restore", label: "Restore" },
      { value: "compare", label: "Compare", icon: "copy" },
      { type: "checkbox", value: "autosave", label: "Autosave" },
    ],
  },
  { type: "divider" },
  { type: "group", items: [{ value: "close", label: "Close" }] },
] as const satisfies readonly DropdownMenuCaseOption[];

const LONG_LIST = Array.from({ length: 14 }, (_, index) => ({
  value: String(index),
  label: `Label ${String(index + 1)}`,
}));

/** Room around the trigger for the menu on any side, off the page's edges. */
const dropdownMenu = (props: Partial<DropdownMenuProps> = {}): Node =>
  vstack(
    { padding: 10, hAlign: "start", minHeight: 300 },
    {
      component: "DropdownMenu",
      props: { trigger: "Actions", items: ACTIONS, ...props },
      children: [],
    },
  );

/**
 * The trigger at the box's center, so the menu fits on every side. The
 * trigger and the menu take whole-pixel widths, so each edge the menu lines
 * up with lands on a whole pixel on both sides.
 */
const centeredMenu = (props: Partial<DropdownMenuProps>): Node =>
  vstack(
    { padding: 10, hAlign: "center", vAlign: "center", minHeight: 400 },
    {
      component: "DropdownMenu",
      props: {
        trigger: "Actions",
        items: ACTIONS,
        triggerWidth: 100,
        menuWidth: 160,
        ...props,
      },
      children: [],
    },
  );

const MENU_OPEN = {
  pseudo: "focus-visible",
  target: "Actions",
  opensPopover: true,
  key: "Enter",
} as const satisfies CaseState;

const PLACEMENTS = [
  ["above", "start"],
  ["above", "end"],
  ["below", "center"],
  ["below", "end"],
  ["start", "start"],
  ["end", "center"],
] as const satisfies readonly (readonly [
  NonNullable<DropdownMenuProps["placement"]>,
  NonNullable<DropdownMenuProps["alignment"]>,
])[];

export const cases: readonly Case[] = [
  {
    id: "dropdown-menu",
    width: 400,
    node: dropdownMenu(),
    state: MENU_OPEN,
  },
  { id: "dropdown-menu-closed", width: 400, node: dropdownMenu() },
  {
    id: "dropdown-menu-button",
    width: 400,
    node: dropdownMenu({ button: {} }),
  },
  {
    id: "dropdown-menu-button-open",
    width: 400,
    node: dropdownMenu({ button: { size: "sm" } }),
    state: MENU_OPEN,
  },
  {
    id: "dropdown-menu-button-no-chevron",
    width: 400,
    node: dropdownMenu({ button: {}, hasChevron: false }),
  },
  {
    id: "dropdown-menu-button-icon-only",
    width: 400,
    node: dropdownMenu({
      button: { variant: "ghost", icon: "moreHorizontal", isIconOnly: true },
    }),
  },
  {
    id: "dropdown-menu-radio",
    width: 400,
    node: dropdownMenu({ items: ROOTS }),
    state: MENU_OPEN,
  },
  {
    id: "dropdown-menu-width",
    width: 400,
    node: dropdownMenu({ menuWidth: 280 }),
    state: MENU_OPEN,
  },
  {
    id: "dropdown-menu-width-string",
    width: 400,
    node: dropdownMenu({ menuWidth: "16rem" }),
    state: MENU_OPEN,
  },
  ...PLACEMENTS.map(([placement, alignment]): Case => ({
    id: `dropdown-menu-placement-${placement}-${alignment}`,
    width: 600,
    node: centeredMenu({ placement, alignment }),
    state: MENU_OPEN,
  })),
  {
    // ArrowUp opens the menu on its last enabled row, which the keyboard
    // highlights. A pointer's hover paints a row the same way: Astryx
    // focuses the row under it, and the kit highlights it.
    id: "dropdown-menu-highlight",
    width: 400,
    node: dropdownMenu(),
    state: { ...MENU_OPEN, key: "ArrowUp" },
  },
  {
    id: "dropdown-menu-icon",
    width: 400,
    node: dropdownMenu({ items: ICONS }),
    state: MENU_OPEN,
  },
  {
    id: "dropdown-menu-description",
    width: 400,
    node: dropdownMenu({ items: DESCRIPTIONS, menuWidth: 280 }),
    state: MENU_OPEN,
  },
  {
    id: "dropdown-menu-link",
    width: 400,
    node: dropdownMenu({ items: LINKS }),
    state: MENU_OPEN,
  },
  {
    id: "dropdown-menu-submenu",
    width: 400,
    node: dropdownMenu({ items: SUBMENUS }),
    state: MENU_OPEN,
  },
  {
    id: "dropdown-menu-submenu-spinner",
    width: 400,
    node: dropdownMenu({
      items: [
        {
          type: "submenu",
          value: "move",
          label: "Move to",
          hasSpinner: true,
          items: [{ value: "inbox", label: "Inbox" }],
        },
      ],
    }),
    state: MENU_OPEN,
  },
  {
    id: "dropdown-menu-checkbox",
    width: 400,
    node: dropdownMenu({ items: CHECKBOXES }),
    state: MENU_OPEN,
  },
  {
    id: "dropdown-menu-checkbox-sm",
    width: 400,
    node: dropdownMenu({ items: CHECKBOXES, button: { size: "sm" } }),
    state: MENU_OPEN,
  },
  {
    id: "dropdown-menu-group",
    width: 400,
    node: dropdownMenu({ items: GROUPS }),
    state: MENU_OPEN,
  },
  {
    id: "dropdown-menu-regions",
    width: 400,
    node: dropdownMenu({
      items: ACTIONS,
      header: "3 files",
      footer: "Edited today",
    }),
    state: MENU_OPEN,
  },
  {
    id: "dropdown-menu-filter",
    width: 400,
    node: dropdownMenu({ items: LONG_LIST, filterFieldText: "Filter labels" }),
    state: MENU_OPEN,
    expectedDiff: {
      reason:
        "The kit keeps focus in a menu's filter field and highlights no row until a key moves; Astryx's field is a control beside the menu, and the menu focuses its first row",
      differences: [
        'text-input "Filter labels": border color, #525252 in Astryx, #f1f1f1 in the port',
        'text-input "Filter labels": shadow, none in Astryx, inset 0 0 0 2 #262626 in the port',
        'item "Label 1": outline, 2px #f1f1f1 -2px out in Astryx, none in the port',
      ],
      lightDifferences: [
        'text-input "Filter labels": border color, #d4d4d4 in Astryx, #1b1b1b in the port',
        'text-input "Filter labels": shadow, none in Astryx, inset 0 0 0 2 #f1f1f1 in the port',
        'item "Label 1": outline, 2px #1b1b1b -2px out in Astryx, none in the port',
      ],
    },
  },
  {
    id: "dropdown-menu-regions-scroll",
    width: 400,
    node: dropdownMenu({
      items: LONG_LIST,
      header: "Labels",
      footer: "14 in all",
    }),
    state: MENU_OPEN,
  },
  {
    // The trigger low in the viewport: the menu fits below but ends within
    // Astryx's 16px gutter from the viewport's bottom, so Astryx flips it
    // above.
    id: "dropdown-menu-placement-below-flip",
    width: 400,
    node: vstack({ padding: 10, hAlign: "start" }, vstack({ height: 545 }), {
      component: "DropdownMenu",
      props: { trigger: "Actions", items: ACTIONS },
      children: [],
    }),
    state: MENU_OPEN,
  },
];
