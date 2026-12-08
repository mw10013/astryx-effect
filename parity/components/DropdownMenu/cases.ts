import type { IconName } from "#astryx-effect/icons.ts";
import type { Case, CaseState, Node } from "#parity/cases.ts";
import {
  ACTIONS,
  type MenuOption,
  type MenuRow,
  vstack,
} from "#parity/shared/cases.ts";

/** A row with the props only `DropdownMenu`'s cases draw. */
export interface DropdownMenuRow extends MenuRow {
  readonly icon?: IconName | undefined;
  readonly description?: string | undefined;
  readonly href?: string | undefined;
  readonly target?: "_blank" | "_self" | undefined;
  readonly rel?: string | undefined;
  readonly hasCloseOnSelect?: boolean | undefined;
}

export type DropdownMenuCaseOption =
  | DropdownMenuRow
  | Exclude<MenuOption, MenuRow>;

/**
 * A menu that hangs off a button, which a case opens with a key. `placement` and `alignment` are Astryx's; the port
 * passes them as the kit's `side` and `align`.
 */
interface DropdownMenuProps {
  readonly trigger: string;
  readonly items: readonly DropdownMenuCaseOption[];
  readonly menuWidth?: number | string | undefined;
  readonly placement?: "above" | "below" | "start" | "end" | undefined;
  readonly alignment?: "start" | "center" | "end" | undefined;
  /** The trigger button's width, in pixels. */
  readonly triggerWidth?: number | undefined;
}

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
