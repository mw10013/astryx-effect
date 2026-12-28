import { Inbox as InboxSvg, User as UserSvg } from "lucide-static";

import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type { ItemLookProps } from "#astryx-effect/Item.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, STATES, vstack, W } from "#parity/shared/cases.ts";

const Inbox = svg(InboxSvg);
const User = svg(UserSvg);

// Text slots, a Lucide icon at the start, which each host draws as its Icon
// at `sm`, `button` for a small Button at the end, and `isPressable` for a
// row with a press handler.
type ItemProps = Omit<
  ItemLookProps<never>,
  "xstyle" | "label" | "description" | "startContent" | "endContent" | "marker"
> & {
  readonly label: string;
  readonly description?: string | undefined;
  readonly marker?: string | undefined;
  readonly startContent?: Glyph | undefined;
  readonly endContent?: string | undefined;
  readonly button?: string | undefined;
  readonly isPressable?: boolean | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Item: {
      readonly props: ItemProps;
      readonly children: readonly [];
    };
  }
}

const item = (props: ItemProps): Node => ({
  component: "Item",
  props,
  children: [],
});
const rows = (...items: ItemProps[]): Node => vstack({}, ...items.map(item));

const PERSON: ItemProps = {
  label: "Alice Johnson",
  description: "Engineering Lead",
  startContent: User,
  endContent: "Admin",
};
const LONG_LABEL =
  "A long label that runs past the width of the row and then on to a second line and a third";
const LONG_DESCRIPTION =
  "A long description that runs past the width of the row and then on to a second line and a third one too";

export const cases: readonly Case[] = [
  {
    id: "item-density",
    width: W,
    node: rows(
      { ...PERSON, density: "compact" },
      { ...PERSON, density: "balanced" },
      { ...PERSON, density: "spacious" },
    ),
  },
  {
    id: "item-align",
    width: W,
    node: rows(
      { ...PERSON, align: "center" },
      { ...PERSON, align: "start" },
      { ...PERSON, align: "first-line", marker: "1." },
    ),
  },
  {
    id: "item-lines",
    width: W,
    node: rows(
      { label: LONG_LABEL, description: LONG_DESCRIPTION },
      {
        label: LONG_LABEL,
        description: LONG_DESCRIPTION,
        labelLines: 2,
        descriptionLines: 2,
      },
      {
        label: LONG_LABEL,
        description: LONG_DESCRIPTION,
        labelLines: 1,
        descriptionLines: 5,
        endContent: "End",
      },
    ),
  },
  {
    id: "item-inline",
    width: W,
    node: rows(
      { label: "Inbox", description: "12 unread", layout: "inline" },
      {
        label: "Inbox",
        description: LONG_DESCRIPTION,
        layout: "inline",
        isPressable: true,
      },
      { label: "No description", layout: "inline" },
    ),
  },
  {
    id: "item-highlighted-selected",
    width: W,
    node: rows(
      { ...PERSON, isHighlighted: true },
      { ...PERSON, isSelected: true },
      { ...PERSON, isHighlighted: true, isSelected: true },
      { ...PERSON, isSelected: true, isPressable: true },
    ),
  },
  {
    id: "item-disabled",
    width: W,
    node: rows(
      { ...PERSON, isDisabled: true },
      { ...PERSON, isDisabled: true, isPressable: true },
      { ...PERSON, isDisabled: true, href: "#item" },
    ),
  },
  ...STATES.map((pseudo) => ({
    id: `item-pressable-${pseudo}`,
    width: W,
    node: ringRoom(
      item({ label: "Inbox", startContent: Inbox, isPressable: true }),
    ),
    state: { pseudo, target: "Inbox" },
  })),
  ...STATES.map((pseudo) => ({
    id: `item-highlighted-${pseudo}`,
    width: W,
    node: ringRoom(
      item({ label: "Inbox", isPressable: true, isHighlighted: true }),
    ),
    state: { pseudo, target: "Inbox" },
  })),
  {
    id: "item-link-focus-visible",
    width: W,
    node: ringRoom(item({ label: "Inbox", href: "#item" })),
    state: { pseudo: "focus-visible", target: "Inbox" },
  },
  {
    id: "item-button-hover",
    width: W,
    node: item({ ...PERSON, button: "Reply", isPressable: true }),
    state: { pseudo: "hover", target: "Reply" },
  },
];
