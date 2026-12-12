import * as Schema from "effect/Schema";

import type { Case, CaseState, Node } from "#parity/cases.ts";
import { MenuRow, ringRoom, STAR, vstack } from "#parity/shared/cases.ts";

/**
 * One item: `onClick` gives it a click handler, `startIcon` a text glyph and
 * `menu` its rows, which the case holds closed until a state opens them.
 */
export const BreadcrumbItemCase = Schema.Struct({
  label: Schema.String,
  href: Schema.optional(Schema.String),
  onClick: Schema.optional(Schema.Boolean),
  isCurrent: Schema.optional(Schema.Boolean),
  startIcon: Schema.optional(Schema.String),
  menu: Schema.optional(Schema.Array(MenuRow)),
  menuSize: Schema.optional(Schema.Literals(["sm", "md", "lg"])),
});
export type BreadcrumbItemCase = typeof BreadcrumbItemCase.Type;

export const BreadcrumbsProps = Schema.Struct({
  variant: Schema.optional(Schema.Literals(["default", "supporting"])),
  separator: Schema.optional(Schema.String),
  label: Schema.optional(Schema.String),
  items: Schema.Array(BreadcrumbItemCase),
});
type BreadcrumbsProps = typeof BreadcrumbsProps.Type;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Breadcrumbs: {
      readonly props: BreadcrumbsProps;
      readonly children: readonly [];
    };
  }
}

const breadcrumbs = (props: BreadcrumbsProps): Node => ({
  component: "Breadcrumbs",
  props,
  children: [],
});
const TRAIL = [
  { label: "Home", href: "#home" },
  { label: "Projects", href: "#projects" },
  { label: "Atlas" },
] as const satisfies readonly BreadcrumbItemCase[];
const FOLDERS = [
  { value: "root", label: "stash" },
  { value: "docs", label: "docs" },
  { value: "old", label: "old", disabled: true },
] as const satisfies readonly MenuRow[];
const W = 400;
/** Room below for the menu, off the page's edges. */
const menuRoom = (node: Node): Node =>
  vstack({ padding: 2, hAlign: "start", minHeight: 220 }, node);
const MENU_OPEN = {
  pseudo: "focus-visible",
  target: "Folders above",
  opensPopover: true,
  key: "Enter",
} as const satisfies CaseState;
const WITH_MENU = [
  { label: "Folders above", menu: FOLDERS },
  { label: "notes", onClick: true },
  { label: "drafts" },
] as const satisfies readonly BreadcrumbItemCase[];

export const cases: readonly Case[] = [
  { id: "breadcrumbs", width: W, node: breadcrumbs({ items: TRAIL }) },
  {
    id: "breadcrumbs-label",
    width: W,
    node: breadcrumbs({ label: "Project path", items: TRAIL }),
  },
  {
    id: "breadcrumbs-supporting",
    width: W,
    node: breadcrumbs({ variant: "supporting", items: TRAIL }),
  },
  {
    id: "breadcrumbs-separator",
    width: W,
    node: breadcrumbs({ separator: "›", items: TRAIL }),
  },
  {
    id: "breadcrumbs-current-middle",
    width: W,
    node: breadcrumbs({
      items: [
        { label: "Home", href: "#home" },
        { label: "Projects", isCurrent: true },
        { label: "Atlas", href: "#atlas" },
      ],
    }),
  },
  {
    // Not current, and no item is: a plain span, drawn as the current one is.
    id: "breadcrumbs-not-current",
    width: W,
    node: breadcrumbs({
      items: [
        { label: "Home", href: "#home" },
        { label: "Atlas", isCurrent: false },
      ],
    }),
  },
  {
    id: "breadcrumbs-on-click",
    width: W,
    node: breadcrumbs({
      items: [
        { label: "stash", onClick: true },
        { label: "notes", onClick: true },
        { label: "drafts" },
      ],
    }),
  },
  {
    id: "breadcrumbs-start-icon",
    width: W,
    node: breadcrumbs({
      items: [
        { label: "Home", href: "#home", startIcon: STAR },
        { label: "Atlas", startIcon: STAR },
      ],
    }),
  },
  {
    id: "breadcrumbs-supporting-start-icon",
    width: W,
    node: breadcrumbs({
      variant: "supporting",
      items: [
        { label: "Home", href: "#home", startIcon: STAR },
        { label: "Atlas", startIcon: STAR },
      ],
    }),
  },
  {
    id: "breadcrumbs-wrap",
    width: 160,
    node: breadcrumbs({ items: TRAIL }),
  },
  {
    id: "breadcrumbs-link-hover",
    width: W,
    node: breadcrumbs({ items: TRAIL }),
    state: { pseudo: "hover", target: "Projects" },
  },
  {
    id: "breadcrumbs-button-hover",
    width: W,
    node: breadcrumbs({ items: WITH_MENU }),
    state: { pseudo: "hover", target: "notes" },
  },
  {
    id: "breadcrumbs-link-focus",
    width: W,
    node: ringRoom(breadcrumbs({ items: TRAIL })),
    state: { pseudo: "focus-visible", target: "Projects" },
  },
  {
    id: "breadcrumbs-button-focus",
    width: W,
    node: ringRoom(breadcrumbs({ items: WITH_MENU })),
    state: { pseudo: "focus-visible", target: "notes" },
  },
  { id: "breadcrumbs-menu", width: W, node: breadcrumbs({ items: WITH_MENU }) },
  {
    id: "breadcrumbs-menu-current",
    width: W,
    node: breadcrumbs({
      items: [
        { label: "Home", href: "#home" },
        { label: "Folders above", menu: FOLDERS, isCurrent: true },
      ],
    }),
  },
  {
    id: "breadcrumbs-menu-open",
    width: W,
    node: menuRoom(breadcrumbs({ items: WITH_MENU })),
    state: MENU_OPEN,
  },
  {
    id: "breadcrumbs-menu-open-supporting",
    width: W,
    node: menuRoom(breadcrumbs({ variant: "supporting", items: WITH_MENU })),
    state: MENU_OPEN,
  },
  {
    id: "breadcrumbs-menu-open-lg",
    width: W,
    node: menuRoom(
      breadcrumbs({
        items: [
          { label: "Folders above", menu: FOLDERS, menuSize: "lg" },
          { label: "drafts" },
        ],
      }),
    ),
    state: MENU_OPEN,
  },
];
