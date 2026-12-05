import {
  Inbox as InboxSvg,
  Settings as SettingsSvg,
  User as UserSvg,
} from "lucide-static";

import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type {
  ListDensity,
  ListEdge,
  ListStyle,
  ListProps as PortListProps,
} from "#astryx-effect/List.ts";
import type { ListItemLookProps } from "#astryx-effect/ListItem.ts";
import type { Case, Node, NodeOf } from "#parity/cases.ts";
import { STATES, W } from "#parity/shared/cases.ts";

const Inbox = svg(InboxSvg);
const Settings = svg(SettingsSvg);
const User = svg(UserSvg);

type ListProps = Omit<PortListProps<never>, "xstyle" | "header"> & {
  readonly header?: string | undefined;
};

// Text slots, a Lucide icon at the start, which each host draws as its Icon
// at `sm`, and `isPressable` for a row with a press handler.
type ListItemProps = Omit<
  ListItemLookProps<never>,
  "xstyle" | "label" | "description" | "startContent" | "endContent"
> & {
  readonly label: string;
  readonly description?: string | undefined;
  readonly startContent?: Glyph | undefined;
  readonly endContent?: string | undefined;
  readonly isPressable?: boolean | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly List: {
      readonly props: ListProps;
      readonly children: readonly NodeOf<"ListItem">[];
    };
    readonly ListItem: {
      readonly props: ListItemProps;
      readonly children: readonly [];
    };
  }
}

const list = (props: ListProps, ...items: ListItemProps[]): Node => ({
  component: "List",
  props,
  children: items.map((item) => ({
    component: "ListItem",
    props: item,
    children: [],
  })),
});
const inCard = (child: Node): Node => ({
  component: "Card",
  props: {},
  children: [child],
});

const THREE: ListItemProps[] = [
  { label: "Inbox", description: "12 unread" },
  { label: "Drafts", description: "2 drafts" },
  { label: "Archive", description: "Older mail" },
];
const PLAIN: ListItemProps[] = [
  { label: "First" },
  { label: "Second" },
  { label: "Third" },
];
const DENSITIES = [
  "compact",
  "balanced",
  "spacious",
] as const satisfies readonly ListDensity[];
const STYLES = [
  "disc",
  "decimal",
  "circle",
] as const satisfies readonly ListStyle[];
const EDGES = [
  "padded",
  "flush",
  "outset",
  "bleed",
] as const satisfies readonly ListEdge[];

export const cases: readonly Case[] = [
  ...DENSITIES.map((density) => ({
    id: `list-density-${density}`,
    width: W,
    node: list({ density }, ...THREE),
  })),
  {
    id: "list-dividers",
    width: W,
    node: list({ hasDividers: true }, ...THREE),
  },
  ...STYLES.map((listStyle) => ({
    id: `list-style-${listStyle}`,
    width: W,
    node: list({ listStyle }, ...PLAIN),
  })),
  {
    id: "list-style-decimal-start",
    width: W,
    node: list({ listStyle: "decimal", start: 9 }, ...PLAIN, {
      label: "Fourth",
    }),
  },
  {
    id: "list-header",
    width: W,
    node: list({ header: "Mailboxes" }, ...THREE),
  },
  ...EDGES.map((edge) => ({
    id: `list-edge-${edge}`,
    width: W,
    node: inCard(
      list(
        { edge, hasDividers: true },
        { label: "Inbox", isPressable: true, isSelected: true },
        { label: "Drafts", isPressable: true },
      ),
    ),
  })),
  {
    id: "list-edge-bleed-header",
    width: W,
    node: inCard(
      list(
        { edge: "bleed", header: "Mailboxes" },
        { label: "Inbox", isPressable: true },
        { label: "Drafts", isPressable: true, isSelected: true },
      ),
    ),
  },
  {
    id: "list-item-slots",
    width: W,
    node: list(
      { density: "spacious" },
      {
        label: "Profile",
        description: "Name, photo and bio",
        startContent: User,
        endContent: "Edit",
      },
      { label: "Settings", startContent: Settings, endContent: "3" },
      { label: "Inbox", startContent: Inbox },
    ),
  },
  {
    id: "list-item-align",
    width: W,
    node: list(
      {},
      {
        label: "Start",
        description: "A second line under the label",
        startContent: User,
        endContent: "End",
        align: "start",
      },
      {
        label: "First line",
        description: "A second line under the label",
        startContent: User,
        endContent: "End",
        align: "first-line",
      },
    ),
  },
  {
    id: "list-item-selected",
    width: W,
    node: list(
      {},
      { label: "Static, selected", isSelected: true },
      { label: "Pressable, selected", isPressable: true, isSelected: true },
      { label: "Link, selected", href: "#list", isSelected: true },
    ),
  },
  {
    id: "list-item-disabled",
    width: W,
    node: list(
      {},
      {
        label: "Pressable",
        description: "Disabled",
        startContent: Inbox,
        endContent: "End",
        isPressable: true,
        isDisabled: true,
      },
      { label: "Link", href: "#list", isDisabled: true },
      { label: "Static", isDisabled: true },
    ),
  },
  {
    id: "list-item-long",
    width: W,
    node: list(
      {},
      {
        label:
          "A long label that runs well past the width of the list and gets cut",
        description:
          "A long description that runs well past the width of the list and gets cut",
        endContent: "End",
      },
    ),
  },
  ...STATES.map((pseudo) => ({
    id: `list-item-pressable-${pseudo}`,
    width: W,
    node: list(
      {},
      { label: "Inbox", startContent: Inbox, isPressable: true },
      { label: "Drafts", isPressable: true },
    ),
    state: { pseudo, target: "Inbox" },
  })),
  ...STATES.map((pseudo) => ({
    id: `list-item-link-${pseudo}`,
    width: W,
    node: list(
      { hasDividers: true },
      { label: "Inbox", href: "#list" },
      { label: "Drafts", href: "#list" },
    ),
    state: { pseudo, target: "Inbox" },
  })),
];
