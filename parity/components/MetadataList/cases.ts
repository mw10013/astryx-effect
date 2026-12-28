import {
  Calendar as CalendarSvg,
  Mail as MailSvg,
  User as UserSvg,
} from "lucide-static";

import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type { MetadataListProps as PortMetadataListProps } from "#astryx-effect/MetadataList.ts";
import type { MetadataListItemProps as PortMetadataListItemProps } from "#astryx-effect/MetadataListItem.ts";
import type { Case, Child, Node, NodeOf } from "#parity/cases.ts";
import { hstack, text, W } from "#parity/shared/cases.ts";

const Calendar = svg(CalendarSvg);
const Mail = svg(MailSvg);
const User = svg(UserSvg);

type MetadataListProps = Omit<
  PortMetadataListProps<never>,
  "xstyle" | "title"
> & {
  readonly title?: string | undefined;
};

// A Lucide icon, which each host draws as its Icon at `sm`; the value is the
// node's one child.
type MetadataListItemProps = Omit<
  PortMetadataListItemProps<never>,
  "xstyle" | "icon" | "children"
> & {
  readonly icon?: Glyph | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly MetadataList: {
      readonly props: MetadataListProps;
      readonly children: readonly NodeOf<"MetadataListItem">[];
    };
    readonly MetadataListItem: {
      readonly props: MetadataListItemProps;
      readonly children: readonly [Child];
    };
  }
}

const metadataList = (
  props: MetadataListProps,
  ...items: (readonly [MetadataListItemProps, Child])[]
): Node => ({
  component: "MetadataList",
  props,
  children: items.map(([item, value]) => ({
    component: "MetadataListItem",
    props: item,
    children: [value],
  })),
});

const ITEMS: (readonly [MetadataListItemProps, Child])[] = [
  [{ label: "Status" }, "Paid"],
  [{ label: "Invoice" }, "INV-2041"],
  [{ label: "Issued" }, "March 4, 2026"],
  [{ label: "Customer" }, "Ada Lovelace"],
];
const WIDE = 640;

export const cases: readonly Case[] = [
  {
    id: "metadata-list-limited",
    width: W,
    node: metadataList({ maxNumOfItems: 2 }, ...ITEMS),
  },
  {
    id: "metadata-list-horizontal-limit",
    width: WIDE,
    node: metadataList(
      { orientation: "horizontal", maxNumOfItems: 2 },
      ...ITEMS,
    ),
  },
  { id: "metadata-list-default", width: W, node: metadataList({}, ...ITEMS) },
  {
    id: "metadata-list-label-width",
    width: W,
    node: metadataList({ label: { width: 120 } }, ...ITEMS),
  },
  {
    id: "metadata-list-label-width-string",
    width: W,
    node: metadataList(
      { label: { position: "start", width: "40%" } },
      ...ITEMS,
    ),
  },
  {
    id: "metadata-list-label-top",
    width: W,
    node: metadataList({ label: { position: "top" } }, ...ITEMS),
  },
  {
    id: "metadata-list-multi",
    width: WIDE,
    node: metadataList({ columns: "multi" }, ...ITEMS),
  },
  {
    id: "metadata-list-multi-start",
    width: WIDE,
    node: metadataList(
      { columns: "multi", label: { position: "start" } },
      ...ITEMS,
    ),
  },
  {
    id: "metadata-list-columns-2",
    width: WIDE,
    node: metadataList({ columns: 2 }, ...ITEMS),
  },
  {
    id: "metadata-list-columns-2-start",
    width: WIDE,
    node: metadataList({ columns: 2, label: { position: "start" } }, ...ITEMS),
  },
  {
    id: "metadata-list-columns-3",
    width: WIDE,
    node: metadataList({ columns: 3 }, ...ITEMS),
  },
  {
    id: "metadata-list-columns-3-start",
    width: WIDE,
    node: metadataList({ columns: 3, label: { position: "start" } }, ...ITEMS),
  },
  {
    id: "metadata-list-horizontal-start",
    width: WIDE,
    node: metadataList(
      { orientation: "horizontal", label: { position: "start" } },
      ...ITEMS,
    ),
  },
  {
    id: "metadata-list-horizontal-top",
    width: WIDE,
    node: metadataList(
      { orientation: "horizontal", label: { position: "top" } },
      ...ITEMS,
    ),
  },
  {
    id: "metadata-list-title-multi",
    width: WIDE,
    node: metadataList(
      { title: "Invoice details", columns: "multi" },
      ...ITEMS,
    ),
  },
  {
    id: "metadata-list-horizontal",
    width: WIDE,
    node: metadataList({ orientation: "horizontal" }, ...ITEMS),
  },
  {
    id: "metadata-list-title",
    width: W,
    node: metadataList({ title: "Invoice details" }, ...ITEMS),
  },
  {
    id: "metadata-list-icons",
    width: W,
    node: metadataList(
      {},
      [{ label: "Owner", icon: User }, "Ada Lovelace"],
      [{ label: "Email", icon: Mail }, "ada@example.com"],
      [{ label: "Joined", icon: Calendar }, "March 4, 2026"],
    ),
  },
  {
    id: "metadata-list-long",
    width: W,
    node: metadataList(
      {},
      [
        { label: "A label long enough to wrap onto a second line" },
        "https://example.com/a/very/long/address/that/has/to/break/somewhere",
      ],
      [
        { label: "Note" },
        "A long value that wraps across several lines in the value column.",
      ],
    ),
  },
  {
    id: "metadata-list-node-values",
    width: W,
    node: metadataList(
      {},
      [
        { label: "Subtotal" },
        hstack({ gap: 2 }, text("3 items"), text("$120.00")),
      ],
      [{ label: "Total" }, text("$129.90", { weight: "bold" })],
    ),
  },
];
