import * as Schema from "effect/Schema";

import type { Case, CaseState, Node } from "#parity/cases.ts";
import {
  BUTTON_SIZES,
  BUTTON_VARIANTS,
  MenuRow,
  vstack,
} from "#parity/shared/cases.ts";

const MoreMenuOption = Schema.Union([
  MenuRow,
  Schema.Struct({ type: Schema.Literal("divider") }),
]);
export type MoreMenuOption = typeof MoreMenuOption.Type;

/**
 * A three-dot menu, which a case opens with a key. `isDisabled` is Astryx's;
 * the port passes it as the kit's `disabled`.
 */
export const MoreMenuProps = Schema.Struct({
  items: Schema.Array(MoreMenuOption),
  label: Schema.optional(Schema.String),
  variant: Schema.optional(
    Schema.Literals(["primary", "secondary", "ghost", "destructive"]),
  ),
  size: Schema.optional(Schema.Literals(["sm", "md", "lg"])),
  isDisabled: Schema.optional(Schema.Boolean),
});
type MoreMenuProps = typeof MoreMenuProps.Type;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly MoreMenu: {
      readonly props: MoreMenuProps;
      readonly children: readonly [];
    };
  }
}

const ITEMS = [
  { value: "edit", label: "Edit" },
  { value: "duplicate", label: "Duplicate", endContent: "⌘D" },
  { value: "archive", label: "Archive", disabled: true },
  { type: "divider" },
  { value: "delete", label: "Delete", variant: "destructive" },
] as const satisfies readonly MoreMenuOption[];

/** Room below the trigger for the menu. */
const moreMenu = (props: Partial<MoreMenuProps> = {}): Node =>
  vstack(
    { padding: 10, hAlign: "start", minHeight: 260 },
    { component: "MoreMenu", props: { items: ITEMS, ...props }, children: [] },
  );

const menuOpen = (target: string) =>
  ({
    pseudo: "focus-visible",
    target,
    opensPopover: true,
    key: "Enter",
  }) as const satisfies CaseState;

export const cases: readonly Case[] = [
  ...BUTTON_VARIANTS.flatMap((variant) =>
    BUTTON_SIZES.map((size): Case => ({
      id: `more-menu-${variant}-${size}`,
      width: 200,
      node: moreMenu({ variant, size }),
    })),
  ),
  {
    id: "more-menu-disabled",
    width: 200,
    node: moreMenu({ isDisabled: true }),
  },
  {
    id: "more-menu-open",
    width: 300,
    node: moreMenu(),
    state: menuOpen("More options"),
  },
  {
    id: "more-menu-open-label",
    width: 300,
    node: moreMenu({ label: "Row actions", size: "lg" }),
    state: menuOpen("Row actions"),
  },
];
