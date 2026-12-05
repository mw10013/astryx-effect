import type { ContextMenuSize } from "#astryx-effect/ContextMenu.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ACTIONS, type MenuOption, vstack, W } from "#parity/shared/cases.ts";

/**
 * A context menu over an area holding one button, which the case opens with
 * a right click on the button.
 */
interface ContextMenuProps {
  readonly area: string;
  readonly items: readonly MenuOption[];
  readonly size?: ContextMenuSize | undefined;
  readonly menuWidth?: number | undefined;
}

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

export const cases: readonly Case[] = [
  ...CONTEXT_MENU_SIZES.map((size) => ({
    id: `context-menu-${size}`,
    width: 400,
    node: contextMenu({ size }),
    state: {
      pseudo: "focus-visible" as const,
      target: "Folder",
      opensPopover: true,
      rightClick: true,
    },
    expectedDiff: {
      reason:
        "The kit places a menu opened at the pointer 2px after it and 5px above it (its `alignOffset` and `sideOffset`), so the first row sits under the pointer, and highlights no row until the pointer moves; Astryx puts the corner at the pointer and highlights the row under it. Shifted by (2, -6) the rows below the first match pixel for pixel",
      maxPixels: { sm: 12_953, md: 13_753, lg: 14_553 }[size],
    },
  })),
  { id: "context-menu-closed", width: W, node: contextMenu() },
];
