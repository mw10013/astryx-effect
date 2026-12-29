// Copyright (c) Meta Platforms, Inc. and affiliates.
// Store content from Astryx 0.7.35 templates/pages/theme-showcase/page.tsx.

import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Badge } from "astryx-effect/Badge.ts";
import { Banner } from "astryx-effect/Banner.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { CheckboxInput } from "astryx-effect/CheckboxInput.ts";
import { AlertDialog } from "astryx-effect/Dialog.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent, LayoutFooter } from "astryx-effect/Layout.ts";
import { MoreMenu } from "astryx-effect/MoreMenu.ts";
import { ScrollableArea } from "astryx-effect/ScrollableArea.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { pixel, proportional, Table } from "astryx-effect/Table.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Folder,
  LayoutGrid,
  List,
  MapPin,
  Plus,
  Search,
  Tag,
} from "lucide-static";

const searchIcon = svg(Search);
const plusIcon = svg(Plus);
const styles = stylex.create({ details: { flexBasis: "7em" } });
const inventory = [
  {
    id: "a",
    name: "Minimalist Watch",
    meta: "Stainless steel, sapphire crystal",
    available: 42,
    location: "Aisle 3",
    category: "Wearables",
    tag: "New",
    variant: "blue" as const,
    src: "/template-assets/Neutral-Watch.png",
    selected: false,
  },
  {
    id: "b",
    name: "Wireless Headphones",
    meta: "ANC, 30hr battery",
    available: 128,
    location: "Aisle 1",
    category: "Audio",
    tag: "Popular",
    variant: "green" as const,
    src: "/template-assets/Neutral-Headphones.png",
    selected: true,
  },
  {
    id: "c",
    name: "Canvas Backpack",
    meta: "Water-resistant, 25L",
    available: 63,
    location: "Aisle 2",
    category: "Bags",
    tag: "Limited",
    variant: "yellow" as const,
    src: "/template-assets/Neutral-Backpack.png",
    selected: false,
  },
  {
    id: "d",
    name: "Leather Wallet",
    meta: "Full-grain, RFID blocking",
    available: 15,
    location: "Aisle 4",
    category: "Wearables",
    tag: "Leather",
    variant: "yellow" as const,
    src: "/template-assets/Neutral-Wallet.png",
    selected: true,
  },
  {
    id: "e",
    name: "Travel Tumbler",
    meta: "Vacuum insulated, 16oz",
    available: 87,
    location: "Aisle 5",
    category: "Drinkware",
    tag: "Drinkware",
    variant: "green" as const,
    src: "/template-assets/Neutral-Tumbler.png",
    selected: false,
  },
  {
    id: "f",
    name: "Linen Throw",
    meta: "Heavyweight, oat",
    available: 24,
    location: "Aisle 6",
    category: "Home",
    tag: "Home",
    variant: "orange" as const,
    src: "/template-assets/Neutral-Blanket.png",
    selected: true,
  },
];
const lowStock = inventory.filter((row) => row.available < 25).length;
const filters = [
  { field: "category", label: "Categories", icon: svg(Folder) },
  { field: "location", label: "Locations", icon: svg(MapPin) },
  { field: "tag", label: "Tags", icon: svg(Tag) },
] as const;
const views = [
  { label: "List view", icon: svg(List), id: "list-view" },
  { label: "Grid view", icon: svg(LayoutGrid), id: "grid-view" },
];
const actions = [
  { value: "edit", label: "Edit" },
  { value: "duplicate", label: "Duplicate" },
  { value: "move-to", label: "Move to…" },
  { value: "delete", label: "Delete" },
];
const optional = Schema.NullOr(Schema.String);
const Message = UiSchema.TaggedEnum({
  Searched: { query: Schema.String },
  Filtered: {
    field: Schema.Literals(["category", "location", "tag"]),
    value: optional,
  },
  Toggled: { id: Schema.String, checked: Schema.Boolean },
  Menu: { id: optional },
  Demo: { id: Schema.String, body: Schema.String },
  Delete: {},
  Cancelled: {},
  Confirmed: {},
});

export const Inventory = Html.component({
  name: "Inventory",
  model: Schema.Struct({
    query: Schema.String,
    category: optional,
    location: optional,
    tag: optional,
    selected: Schema.Array(Schema.String),
    menu: optional,
    confirm: Schema.Boolean,
  }),
  message: Message,
}).make({
  init: () => ({
    query: "",
    category: null,
    location: null,
    tag: null,
    selected: inventory.filter((row) => row.selected).map((row) => row.id),
    menu: null,
    confirm: false,
  }),
  update: {
    Searched: ($, { query }) => $.evolve({ query: () => query }),
    Filtered: ($, { field, value }) => ({ ...$.model, [field]: value }),
    Toggled: ($, { id, checked }) =>
      $.evolve({
        selected: (ids) =>
          checked ? [...ids, id] : ids.filter((key) => key !== id),
      }),
    Menu: ($, { id }) => $.evolve({ menu: () => id }),
    Demo: ($, { id, body }) =>
      $.send(ToastProvider, showToast({ uniqueID: id, body })),
    Delete: ($) => $.evolve({ confirm: true }),
    Cancelled: ($) => $.evolve({ confirm: false }),
    Confirmed: ($) =>
      $.evolve({ confirm: false }).send(
        ToastProvider,
        showToast({
          uniqueID: "row-delete",
          body: "Demo: the item would be deleted here",
        }),
      ),
  },
  view: (h, model) => {
    const query = model.query.toLowerCase();
    const rows = inventory.filter(
      (row) =>
        `${row.name} ${row.meta}`.toLowerCase().includes(query) &&
        filters.every(
          ({ field }) => model[field] === null || model[field] === row[field],
        ),
    );
    return Card(h, { padding: 0 }).children(
      VStack(h, { gap: 0 }).children(
        HStack(h, { hAlign: "between", vAlign: "center", padding: 6 }).children(
          Heading(h, { level: 2 }).children("Inventory"),
          Button(h, {
            label: "Add item",
            variant: "primary",
            size: "sm",
            icon: Icon(h, { icon: plusIcon, size: "sm" }),
            onPress: Message.Demo({
              id: "add-item",
              body: "Demo: a new item form would open here",
            }),
          }),
        ),
        Divider(h, { variant: "subtle" }),
        ScrollableArea(
          h,
          {
            label: "Inventory filters",
            axis: "inline",
            paddingBlock: 4,
            paddingInline: 6,
          },
          HStack(h, { gap: 3, vAlign: "center", hAlign: "between" }).children(
            HStack(h, { gap: 2, vAlign: "center" }).children(
              TextInput(h, {
                label: "Search inventory",
                isLabelHidden: true,
                placeholder: "Type and hit enter…",
                props: { value: model.query },
                onUpdate: ({ value }) => Message.Searched({ query: value }),
                startIcon: searchIcon,
                width: 240,
              }),
              HStack(h, { gap: 2, wrap: "wrap", vAlign: "center" }).children(
                filters.map(({ field, label, icon }) =>
                  Selector(h, {
                    key: field,
                    label,
                    isLabelHidden: true,
                    size: "sm",
                    startIcon: icon,
                    hasClear: true,
                    props: {
                      placeholder: label,
                      items: [...new Set(inventory.map((row) => row[field]))],
                      value: model[field],
                    },
                    onEmit: {
                      Picked: ({ value }) =>
                        Message.Filtered({
                          field,
                          value: typeof value === "string" ? value : null,
                        }),
                    },
                  }),
                ),
              ),
            ),
            HStack(h, { gap: 1, vAlign: "center" }).children(
              views.map(({ label, icon, id }) =>
                Tooltip(h, {
                  key: id,
                  content: label,
                  view: ({ trigger }) =>
                    Button(h, {
                      variant: "ghost",
                      size: "sm",
                      isIconOnly: true,
                      label,
                      tooltip: trigger,
                      icon: Icon(h, { icon, size: "sm" }),
                      onPress: Message.Demo({
                        id,
                        body: `Demo: the ${label.toLowerCase()} would show here`,
                      }),
                    }),
                }),
              ),
            ),
          ),
        ),
        VStack(h, { paddingInline: 6, paddingBlockEnd: 4 }).children(
          Banner(h, {
            status: "warning",
            title: `${String(lowStock)} items are running low`,
          }),
        ),
        VStack(h, { paddingInline: 6, paddingBlockEnd: 2 }).children(
          Table(h, {
            "aria-label": "Inventory",
            idKey: "id",
            data: rows,
            columns: [
              {
                key: "select",
                header: VisuallyHidden(h).children("Select"),
                width: pixel(64),
                renderCell: ({ name, id }) =>
                  CheckboxInput(h, {
                    key: id,
                    label: `Select ${name}`,
                    isLabelHidden: true,
                    props: { checked: model.selected.includes(id) },
                    onEmit: {
                      Toggled: ({ checked }) =>
                        Message.Toggled({ id, checked }),
                    },
                  }),
              },
              {
                key: "item",
                header: "Item",
                width: proportional(3, { minWidth: 160 }),
                renderCell: ({ src, name, meta }) =>
                  HStack(h, {
                    gap: 3,
                    vAlign: "center",
                    wrap: "wrap",
                  }).children(
                    VStack(h, { width: 40 }).children(
                      AspectRatio(
                        h,
                        { ratio: 1, fit: "cover" },
                        h.img.attrs({ src, alt: "" }),
                      ),
                    ),
                    VStack(h, {
                      gap: 0,
                      xstyle: [stackItem({ size: "fill" }), styles.details],
                    }).children(
                      Text(h, { type: "body", weight: "bold" }).children(name),
                      Text(h, {
                        type: "supporting",
                        color: "secondary",
                      }).children(meta),
                    ),
                  ),
              },
              {
                key: "available",
                header: "Available",
                width: pixel(100),
                renderCell: (row) =>
                  Text(h, { type: "body" }).children(String(row.available)),
              },
              {
                key: "location",
                header: "Location",
                width: pixel(100),
                renderCell: (row) =>
                  Text(h, { type: "body" }).children(row.location),
              },
              {
                key: "tags",
                header: "Tags",
                width: proportional(2, { minWidth: 80 }),
                align: "end",
                renderCell: ({ tag, variant }) =>
                  HStack(h, { gap: 1, wrap: "wrap", hAlign: "end" }).children(
                    Badge(h, { label: tag, variant }),
                  ),
              },
              {
                key: "actions",
                header: VisuallyHidden(h).children("Actions"),
                width: pixel(64),
                align: "end",
                renderCell: ({ id }) =>
                  MoreMenu(h, {
                    key: id,
                    label: "Row actions",
                    size: "sm",
                    props: { open: model.menu === id, items: actions },
                    items: [
                      { value: "edit" },
                      { value: "duplicate" },
                      { value: "move-to" },
                      { type: "divider" },
                      { value: "delete" },
                    ],
                    onEmit: {
                      RequestedOpen: () => Message.Menu({ id }),
                      RequestedClose: () => Message.Menu({ id: null }),
                      Picked: ({ value }) =>
                        value === "delete"
                          ? Message.Delete()
                          : Message.Demo({
                              id: `row-${value}`,
                              body: `Demo: ${value === "move-to" ? "moving the item" : value} would happen here`,
                            }),
                      Highlighted: () => undefined,
                      RequestedQuery: () => undefined,
                      Settled: () => undefined,
                    },
                  }),
              },
            ],
            density: "spacious",
            dividers: "rows",
            hasHover: true,
          }),
        ),
        AlertDialog(
          h,
          {
            props: { open: model.confirm },
            onEmit: {
              RequestedOpen: () => undefined,
              RequestedClose: () => Message.Cancelled(),
              Settled: () => undefined,
            },
          },
          (dialog) =>
            Layout(h, {
              content: LayoutContent(h).children(
                dialog
                  .title(Heading(h, { level: 2 }))
                  .children("Delete this item?"),
                dialog
                  .description(
                    Text(h, { as: "p", type: "body", color: "secondary" }),
                  )
                  .children("This demo won't delete anything."),
              ),
              footer: LayoutFooter(
                h,
                {},
                HStack(h, { gap: 2, hAlign: "end" }).children(
                  Button(h, {
                    label: "Cancel",
                    variant: "ghost",
                    element: dialog.close(h.button),
                  }),
                  Button(h, {
                    label: "Delete",
                    variant: "destructive",
                    onPress: Message.Confirmed(),
                  }),
                ),
              ),
            }),
        ),
      ),
    );
  },
});
