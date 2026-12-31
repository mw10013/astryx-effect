import * as Schema from "effect/Schema";

import type { ContextMenuSize } from "#astryx-effect/ContextMenu.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ACTIONS, MenuOption, vstack, W } from "#parity/shared/cases.ts";

/**
 * A context menu over an area holding one button, which the case opens with
 * a right click on the button.
 */
export const ContextMenuProps = Schema.Struct({
  area: Schema.String,
  items: Schema.Array(MenuOption),
  size: Schema.optional(Schema.Literals(["sm", "md", "lg"])),
  menuWidth: Schema.optional(Schema.Number),
});
type ContextMenuProps = typeof ContextMenuProps.Type;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ContextMenu: {
      readonly props: ContextMenuProps;
      readonly children: readonly [];
    };
  }
}

const contextMenu = (props: Partial<ContextMenuProps> = {}): Node =>
  vstack(
    { padding: 10, hAlign: "start", minHeight: 300 },
    {
      component: "ContextMenu",
      props: { area: "Folder", items: ACTIONS, ...props },
      children: [],
    },
  );
const CONTEXT_MENU_SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly ContextMenuSize[];

const OPEN = {
  pseudo: "focus-visible",
  target: "Folder",
  opensPopover: true,
  rightClick: true,
} as const;
const AT_POINTER = {
  reason:
    "The kit places a menu opened at the pointer 2px after it and 5px above it (its `alignOffset` and `sideOffset`), so the first row sits under the pointer, and highlights no row until the pointer moves; Astryx puts the corner at the pointer and highlights the first row, which then lies under it, and its trigger's fill differs while the menu is open. Shifted by (2, -6) the rows below the first match pixel for pixel",
  differences: [
    'button "Folder": fill, #343434 in Astryx, #2a2a2a in the port',
    'item "Rename": only Astryx draws it',
    'context-menu "Rename" and more: place',
  ],
  lightDifferences: [
    'button "Folder": fill, #e4e4e4 in Astryx, #f0f0f0 in the port',
    'item "Rename": only Astryx draws it',
    'context-menu "Rename" and more: place',
  ],
} as const;

export const cases: readonly Case[] = [
  ...CONTEXT_MENU_SIZES.map((size) => ({
    id: `context-menu-${size}`,
    width: 400,
    node: contextMenu({ size }),
    state: OPEN,
    expectedDiff: AT_POINTER,
  })),
  {
    id: "context-menu-menu-width",
    width: 400,
    node: contextMenu({ menuWidth: 240 }),
    state: OPEN,
    expectedDiff: AT_POINTER,
  },
  { id: "context-menu-closed", width: W, node: contextMenu() },
];
