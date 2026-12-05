import type { Case, CaseState, ExpectedDiff, Node } from "#parity/cases.ts";
import { ACTIONS, type MenuOption, vstack } from "#parity/shared/cases.ts";

/**
 * A menu that hangs off a button, which the case opens with Enter. The kit's
 * `align` is `start`, Astryx's default `alignment`.
 */
interface DropdownMenuProps {
  readonly trigger: string;
  readonly items: readonly MenuOption[];
  readonly menuWidth?: number | undefined;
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
] as const satisfies readonly MenuOption[];

/** Room below for the menu, off the page's edges. */
const dropdownMenu = (props: Partial<DropdownMenuProps> = {}): Node =>
  vstack(
    { padding: 10, hAlign: "start", minHeight: 300 },
    {
      component: "DropdownMenu",
      props: { trigger: "Actions", items: ACTIONS, ...props },
      children: [],
    },
  );
/** Measured on the first row, which both sides highlight on open. */
const MENU_HIGHLIGHT = {
  reason:
    "The highlighted first row's fill is one level of 255 lighter on the port (39 against 38), and up to 20 of its pixels pass the threshold",
  maxPixels: 20,
} as const satisfies ExpectedDiff;
const MENU_OPEN = {
  pseudo: "focus-visible",
  target: "Actions",
  opensPopover: true,
  key: "Enter",
} as const satisfies CaseState;

export const cases: readonly Case[] = [
  {
    id: "dropdown-menu",
    width: 400,
    node: dropdownMenu(),
    state: MENU_OPEN,
    expectedDiff: MENU_HIGHLIGHT,
  },
  {
    id: "dropdown-menu-radio",
    width: 400,
    node: dropdownMenu({ items: ROOTS }),
    state: MENU_OPEN,
    expectedDiff: MENU_HIGHLIGHT,
  },
  {
    id: "dropdown-menu-width",
    width: 400,
    node: dropdownMenu({ menuWidth: 280 }),
    state: MENU_OPEN,
    expectedDiff: MENU_HIGHLIGHT,
  },
];
