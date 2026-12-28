// Copyright (c) Meta Platforms, Inc. and affiliates.
// Page data and layout from Astryx 0.7.35 templates/pages/editor/page.tsx.

import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Button } from "astryx-effect/Button.ts";
import { Center } from "astryx-effect/Center.ts";
import { ClickableCard } from "astryx-effect/ClickableCard.ts";
import { Dialog } from "astryx-effect/Dialog.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import {
  Layout,
  LayoutContent,
  LayoutHeader,
  LayoutPanel,
} from "astryx-effect/Layout.ts";
import { List } from "astryx-effect/List.ts";
import { Section } from "astryx-effect/Section.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { Spinner } from "astryx-effect/Spinner.ts";
import { proportional, Table } from "astryx-effect/Table.ts";
import { makeTabList } from "astryx-effect/TabList.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextArea } from "astryx-effect/TextArea.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Toolbar } from "astryx-effect/Toolbar.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Banknote,
  ChevronDown,
  ChevronUp,
  Columns3,
  Ellipsis,
  Eye,
  FileText,
  Film,
  Grid2x2,
  Image,
  Lock,
  Megaphone,
  MessageSquare,
  Monitor,
  MousePointerClick,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  SquarePen,
  Tablet,
  Trash2,
  X,
} from "lucide-static";

const Kind = Schema.Literals([
  "hero",
  "text",
  "image",
  "button",
  "cards",
  "features",
  "cta",
]);
const Viewport = Schema.Literals(["desktop", "tablet", "phone"]);
const Tab = Schema.Literals(["blocks", "properties"]);
const Alignment = Schema.Literals(["left", "center", "right"]);
const Variant = Schema.Literals(["primary", "secondary", "ghost"]);
const Size = Schema.Literals(["sm", "md", "lg"]);
const Fields = Schema.Struct({
  content: Schema.optional(Schema.String),
  activity: Schema.optional(Schema.Literals(["transactions", "example"])),
  heading: Schema.optional(Schema.String),
  description: Schema.optional(Schema.String),
  buttonLabel: Schema.optional(Schema.String),
  alignment: Schema.optional(Alignment),
  variant: Schema.optional(Variant),
  size: Schema.optional(Size),
});
const Block = Schema.Struct({
  id: Schema.Number,
  kind: Kind,
  label: Schema.String,
  fields: Fields,
});
type Block = typeof Block.Type;

const catalog: Record<
  typeof Kind.Type,
  { label: string; icon: Glyph; fields: typeof Fields.Type }
> = {
  hero: {
    label: "Hero",
    icon: svg(Grid2x2),
    fields: {
      heading: "New Hero",
      description: "Subtitle goes here",
      buttonLabel: "Click Me",
      alignment: "center",
    },
  },
  text: {
    label: "Text",
    icon: svg(FileText),
    fields: { content: "Enter your text here." },
  },
  image: { label: "Image", icon: svg(Image), fields: {} },
  button: {
    label: "Button",
    icon: svg(MousePointerClick),
    fields: { buttonLabel: "Button", variant: "primary", size: "md" },
  },
  cards: { label: "Cards", icon: svg(Columns3), fields: {} },
  features: {
    label: "Features",
    icon: svg(Sparkles),
    fields: { heading: "Activity", activity: "example" },
  },
  cta: {
    label: "CTA",
    icon: svg(Megaphone),
    fields: { heading: "Call to Action", description: "Description text" },
  },
};

const initial: Block[] = [
  {
    id: 2,
    kind: "features",
    label: "Recent Transactions",
    fields: {
      heading: "Recent Transactions",
      activity: "transactions",
      description: "Your latest account activity.",
    },
  },
  {
    id: 3,
    kind: "text",
    label: "Syncing State",
    fields: {
      heading: "Syncing your accounts",
      description:
        "We're pulling in your latest transactions.\nThis usually takes a few seconds.",
      buttonLabel: "Cancel",
    },
  },
  {
    id: 4,
    kind: "cta",
    label: "Trust Notice",
    fields: {
      heading: "Adding devices from people you trust",
      description:
        "When you approve a request, you grant someone full access to your account. They'll be able to change reservations and send messages on your behalf.",
    },
  },
];

const transactions = [
  {
    id: "t1",
    name: "Blue Bottle Coffee",
    category: "Food & Drink",
    date: "Today, 10:24 AM",
    amount: "-$6.50",
  },
  {
    id: "t2",
    name: "Whole Foods Market",
    category: "Groceries",
    date: "Yesterday",
    amount: "-$142.30",
  },
  {
    id: "t3",
    name: "Stripe Payout",
    category: "Income",
    date: "Oct 12",
    amount: "+$4,200.00",
  },
  {
    id: "t4",
    name: "Uber Technologies",
    category: "Transport",
    date: "Oct 11",
    amount: "-$24.10",
  },
  {
    id: "t5",
    name: "Netflix Subscription",
    category: "Entertainment",
    date: "Oct 10",
    amount: "-$19.99",
  },
];
const newItems = [
  {
    id: "t1",
    name: "New Item",
    category: "General",
    date: "Today",
    amount: "$0.00",
  },
];

const categories: Record<string, Glyph> = {
  "Food & Drink": svg(ShoppingBag),
  Groceries: svg(ShoppingCart),
  Income: svg(Banknote),
  Transport: svg(MessageSquare),
  Entertainment: svg(Film),
};

const icons = {
  more: svg(Ellipsis),
  lock: svg(Lock),
  create: svg(SquarePen),
  edit: svg(SlidersHorizontal),
  preview: svg(Eye),
  close: svg(X),
  up: svg(ChevronUp),
  down: svg(ChevronDown),
  remove: svg(Trash2),
};

const viewports = [
  { value: "desktop", label: "Desktop", icon: svg(Monitor), width: 960 },
  { value: "tablet", label: "Tablet", icon: svg(Tablet), width: 768 },
  { value: "phone", label: "Phone", icon: svg(Smartphone), width: 375 },
] as const;
const ViewportPicker = makeSegmentedControl({ value: Viewport });
const Tabs = makeTabList({ value: Tab });
const PHONE_QUERY = "(max-width: 768px)";

const styles = stylex.create({
  page: { height: "100dvh", maxHeight: "100%" },
  sidePanel: { display: { default: null, [`@media ${PHONE_QUERY}`]: "none" } },
  canvas: (maxWidth: number) => ({
    maxWidth,
    width: "100%",
    marginInline: "auto",
  }),
  selected: {
    outlineWidth: 2,
    outlineStyle: "solid",
    outlineColor: colorVars["--color-border-blue"],
    outlineOffset: -2,
  },
  circle: {
    borderRadius: "50%",
    backgroundColor: colorVars["--color-background-muted"],
  },
});

const Model = Schema.Struct({
  blocks: Schema.Array(Block),
  nextId: Schema.Number,
  selected: Schema.NullOr(Schema.Number),
  mobile: Schema.Boolean,
  open: Schema.Boolean,
  tab: Tab,
  viewport: Viewport,
});
type Model = typeof Model.Type;

const Message = UiSchema.TaggedEnum({
  ChangedScreen: { mobile: Schema.Boolean },
  PickedViewport: { value: Viewport },
  PickedTab: { value: Tab },
  Customize: { open: Schema.Boolean },
  Added: { kind: Kind },
  Selected: { id: Schema.Number },
  Moved: { id: Schema.Number, offset: Schema.Literals([-1, 1]) },
  Deleted: { id: Schema.Number },
  Edited: { id: Schema.Number, patch: Fields },
  Preview: {},
  Publish: {},
});
type H = Html.H<typeof Message.Type>;

const small = (h: H, icon: Glyph) => Icon(h, { icon, size: "sm" });
const supporting = (h: H, text: string) =>
  Text(h, { type: "supporting", color: "secondary" }).children(text);
const textOr = (value: string | undefined, fallback: string) =>
  value === "" ? fallback : (value ?? fallback);

const activity = (h: H, { id, fields }: Block) => [
  HStack(h, {
    gap: 3,
    vAlign: "start",
    hAlign: "between",
    paddingBlockEnd: 4,
  }).children(
    VStack(h, { gap: 1 }).children(
      Heading(h, { level: 3, accessibilityLevel: 2 }).children(
        textOr(fields.heading, "Features"),
      ),
      fields.description ? supporting(h, fields.description) : null,
    ),
    Button(h, {
      label: "View All",
      variant: "secondary",
      size: "sm",
      onPress: Message.Selected({ id }),
    }),
  ),
  Table(h, {
    key: String(id),
    "aria-label": textOr(fields.heading, "Features"),
    data: fields.activity === "transactions" ? transactions : newItems,
    idKey: "id",
    hasHover: true,
    columns: [
      {
        key: "name",
        header: "Transaction",
        width: proportional(3, { minWidth: 180 }),
        renderCell: (item) =>
          HStack(h, { gap: 3, vAlign: "center" }).children(
            Icon(h, {
              icon: categories[item.category] ?? catalog.features.icon,
            }),
            VStack(h, { gap: 0 }).children(
              Text(h, { type: "label", weight: "semibold" }).children(
                item.name,
              ),
              supporting(h, item.category),
            ),
          ),
      },
      {
        key: "date",
        header: "Date",
        width: proportional(2, { minWidth: 120 }),
        renderCell: (item) =>
          Text(h, { type: "body", color: "secondary" }).children(item.date),
      },
      {
        key: "amount",
        header: "Amount",
        width: proportional(2, { minWidth: 120 }),
        renderCell: (item) =>
          Text(h, {
            type: "label",
            weight: "semibold",
            hasTabularNumbers: true,
          }).children(item.amount),
      },
      {
        key: "actions",
        header: VisuallyHidden(h).children("Actions"),
        width: proportional(1, { minWidth: 60 }),
        renderCell: () =>
          Button(h, {
            label: "More",
            icon: small(h, icons.more),
            variant: "ghost",
            size: "sm",
            isIconOnly: true,
            onPress: Message.Selected({ id }),
          }),
      },
    ],
  }),
];

const preview = (h: H, block: Block) => {
  const { kind, fields, id } = block;
  const { heading, description, buttonLabel } = fields;
  const onPress = Message.Selected({ id });
  switch (kind) {
    case "hero": {
      return VStack(h, { gap: 4 }).children(
        Heading(h, { level: 2 }).children(textOr(heading, "Hero Heading")),
        supporting(h, textOr(description, "Subtitle text goes here")),
        buttonLabel ? Button(h, { label: buttonLabel, onPress }) : null,
      );
    }
    case "text": {
      return heading
        ? EmptyState(h, {
            title: heading,
            description,
            icon: Spinner(h),
            actions: buttonLabel
              ? Button(h, { label: buttonLabel, variant: "secondary", onPress })
              : undefined,
          })
        : Text(h, { type: "body" }).children(
            fields.content ?? "Text content goes here",
          );
    }
    case "image": {
      return EmptyState(h, {
        title: "Image Block",
        description: "Drop an image or enter a URL",
        icon: Icon(h, { icon: catalog.image.icon }),
        isCompact: true,
      });
    }
    case "button": {
      return Center(h).children(
        Button(h, {
          label: textOr(buttonLabel, "Button"),
          variant: fields.variant,
          size: fields.size,
          onPress,
        }),
      );
    }
    case "features": {
      return activity(h, block);
    }
    case "cards": {
      return VStack(h, { gap: 4 }).children(
        Heading(h, { level: 3, accessibilityLevel: 2 }).children("Cards"),
        Divider(h),
        List(h, { density: "balanced", hasDividers: false }, [
          {
            label: "Pricing",
            description: "Flexible plans for every team size.",
          },
          { label: "Support", description: "Get help whenever you need it." },
        ]),
      );
    }
    case "cta": {
      return HStack(h, { gap: 4, vAlign: "start" }).children(
        Center(h, { width: 40, height: 40, xstyle: styles.circle }).children(
          Icon(h, { icon: icons.lock, color: "secondary" }),
        ),
        VStack(h, { gap: 1 }).children(
          Text(h, { type: "label", weight: "semibold" }).children(
            textOr(heading, "Notice"),
          ),
          supporting(h, textOr(description, "Description text")),
        ),
      );
    }
  }
};

const properties = (h: H, block: Block | undefined) => {
  if (!block)
    return EmptyState(h, {
      title: "No block selected",
      description: "Select a block to edit its properties",
      isCompact: true,
    });
  const { id, kind, fields } = block;
  if (kind === "cards" || kind === "image")
    return EmptyState(h, {
      title: "No configurable properties",
      isCompact: true,
    });
  const edit = (patch: typeof Fields.Type) => Message.Edited({ id, patch });
  const input = (label: string, key: "heading" | "buttonLabel") =>
    TextInput(h, {
      label,
      key: `${String(id)}-${key}`,
      props: { value: fields[key] ?? "" },
      onUpdate: ({ value }) => edit({ [key]: value }),
    });
  const pick = (
    label: string,
    current: string,
    items: readonly { label: string; value: string }[],
    change: (value: string) => typeof Fields.Type,
  ) =>
    Selector(h, {
      key: `${String(id)}-${label}`,
      label,
      props: { value: current, items },
      onEmit: {
        Picked: ({ value }) =>
          typeof value === "string" ? edit(change(value)) : undefined,
      },
    });
  if (kind === "button")
    return VStack(h, { gap: 4 }).children(
      input("Label", "buttonLabel"),
      pick(
        "Variant",
        fields.variant ?? "primary",
        [
          { label: "Primary", value: "primary" },
          { label: "Secondary", value: "secondary" },
          { label: "Ghost", value: "ghost" },
        ],
        (value) => ({ variant: Schema.is(Variant)(value) ? value : "primary" }),
      ),
      pick(
        "Size",
        fields.size ?? "md",
        [
          { label: "Small", value: "sm" },
          { label: "Medium", value: "md" },
          { label: "Large", value: "lg" },
        ],
        (value) => ({ size: Schema.is(Size)(value) ? value : "md" }),
      ),
    );
  return VStack(h, { gap: 4 }).children(
    input("Heading", "heading"),
    TextArea(h, {
      key: String(id),
      label: kind === "hero" ? "Subheading" : "Description",
      props: { value: fields.description ?? "" },
      onUpdate: ({ value }) => edit({ description: value }),
    }),
    kind === "hero" || kind === "text"
      ? input("Button Label", "buttonLabel")
      : null,
    kind === "hero"
      ? pick(
          "Alignment",
          fields.alignment ?? "center",
          [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
            { label: "Right", value: "right" },
          ],
          (value) => ({
            alignment: Schema.is(Alignment)(value) ? value : "center",
          }),
        )
      : null,
  );
};

const blocksPanel = (h: H, model: Model) => {
  const action = (label: string, icon: Glyph, onPress: typeof Message.Type) =>
    Button(h, {
      label,
      icon: small(h, icon),
      variant: "ghost",
      size: "sm",
      isIconOnly: true,
      onPress,
    });
  return VStack(h, { gap: 2 }).children(
    VStack(h, { gap: 1 }).children(
      Heading(h, { level: 4, accessibilityLevel: 2 }).children("Add Block"),
      List(
        h,
        { density: "balanced", hasDividers: false },
        Kind.literals.map((kind) => ({
          label: catalog[kind].label,
          startContent: Icon(h, {
            icon: catalog[kind].icon,
            color: "secondary",
          }),
          onPress: Message.Added({ kind }),
        })),
      ),
    ),
    VStack(h, { gap: 1 }).children(
      Heading(h, { level: 4, accessibilityLevel: 2 }).children("Layers"),
      List(
        h,
        { density: "balanced", hasDividers: false },
        model.blocks.map(({ id, kind, label }) => ({
          label,
          isSelected: id === model.selected,
          onPress: Message.Selected({ id }),
          startContent: Icon(h, {
            icon: catalog[kind].icon,
            color: "secondary",
          }),
          endContent: HStack(h, { gap: 1 }).children(
            action("Move up", icons.up, Message.Moved({ id, offset: -1 })),
            action("Move down", icons.down, Message.Moved({ id, offset: 1 })),
            action("Delete", icons.remove, Message.Deleted({ id })),
          ),
        })),
      ),
    ),
  );
};

const editing = (h: H, model: Model) =>
  VStack(h, { gap: 4 }).children(
    VStack(h, { gap: 0 }).children(
      Tabs(
        h,
        {
          "aria-label": "Customize",
          layout: "fill",
          props: { value: model.tab },
          onEmit: { Selected: ({ value }) => Message.PickedTab({ value }) },
        },
        [
          { value: "blocks", label: "Blocks" },
          { value: "properties", label: "Properties" },
        ],
      ),
      Divider(h),
    ),
    Section(
      h,
      { variant: "transparent", padding: 4 },
      model.tab === "blocks"
        ? blocksPanel(h, model)
        : properties(
            h,
            model.blocks.find((block) => block.id === model.selected),
          ),
    ),
  );

const panel = (h: H, model: Model) => {
  const title = Heading(h, { level: 2, accessibilityLevel: 1 }).children(
    "Page Editor",
  );
  const header = model.mobile
    ? HStack(h, { gap: 3, vAlign: "center", hAlign: "between" }).children(
        title,
        HStack(h, { gap: 2, vAlign: "center" }).children(
          Button(h, {
            label: "Edit",
            icon: small(h, icons.edit),
            variant: "ghost",
            isIconOnly: true,
            onPress: Message.Customize({ open: true }),
          }),
          Button(h, {
            label: "Publish",
            variant: "primary",
            onPress: Message.Publish(),
          }),
        ),
      )
    : VStack(h, { gap: 4 }).children(
        title,
        Toolbar(h, {
          label: "Viewport and actions",
          props: { items: [{ value: "preview" }, { value: "publish" }] },
          startContent: () =>
            ViewportPicker(
              h,
              {
                label: "Viewport size",
                props: { value: model.viewport },
                onEmit: {
                  Picked: ({ value }) => Message.PickedViewport({ value }),
                },
              },
              viewports.map(({ value, label, icon }) => ({
                value,
                label,
                icon: small(h, icon),
                isLabelHidden: true,
              })),
            ),
          endContent: (t) =>
            HStack(h, { gap: 2 }).children(
              Button(h, {
                label: "Preview",
                icon: small(h, icons.preview),
                variant: "ghost",
                isIconOnly: true,
                element: t.button({
                  value: "preview",
                  element: h.button.on("click", Message.Preview()),
                }),
              }),
              Button(h, {
                label: "Publish",
                variant: "primary",
                element: t.button({
                  value: "publish",
                  element: h.button.on("click", Message.Publish()),
                }),
              }),
            ),
        }),
      );
  return LayoutPanel(h, {
    hasDivider: !model.mobile,
    padding: 0,
    width: model.mobile ? "100%" : 320,
    xstyle: model.mobile ? undefined : styles.sidePanel,
  }).children(
    VStack(h, { gap: 4 }).children(
      Section(h, { variant: "transparent", padding: 4 }, header),
      model.mobile ? null : editing(h, model),
    ),
  );
};

const customize = (h: H, model: Model) =>
  Dialog(
    h,
    {
      variant: "fullscreen",
      padding: 0,
      props: { open: model.open },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => Message.Customize({ open: false }),
        Settled: () => undefined,
      },
    },
    (dialog) =>
      Layout(h, {
        header: LayoutHeader(
          h,
          { hasDivider: true },
          HStack(h, { gap: 3, vAlign: "center", hAlign: "between" }).children(
            dialog.title(Heading(h, { level: 3 })).children("Customize"),
            Button(h, {
              label: "Close",
              icon: small(h, icons.close),
              variant: "ghost",
              isIconOnly: true,
              element: dialog.close(h.button),
            }),
          ),
        ),
        content: LayoutContent(h, { padding: 0 }).children(editing(h, model)),
      }),
  );

export const Editor = Html.component({
  name: "Editor",
  model: Model,
  message: Message,
}).make({
  init: (): Model => ({
    blocks: initial,
    nextId: 5,
    selected: null,
    mobile: false,
    open: false,
    tab: "blocks",
    viewport: "desktop",
  }),
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(PHONE_QUERY, (mobile) =>
      Message.ChangedScreen({ mobile }),
    ),
  ],
  update: {
    ChangedScreen: ($, { mobile }) => $.evolve({ mobile, open: false }),
    PickedViewport: ($, { value }) => $.evolve({ viewport: () => value }),
    PickedTab: ($, { value }) => $.evolve({ tab: () => value }),
    Customize: ($, { open }) => $.evolve({ open }),
    Added: ($, { kind }) => {
      const id = $.model.nextId;
      const { label, fields } = catalog[kind];
      return $.evolve({
        nextId: id + 1,
        blocks: (blocks) => [...blocks, { id, kind, label, fields }],
        selected: id,
        tab: "properties",
      });
    },
    Selected: ($, { id }) =>
      $.evolve({
        selected: (current) => (current === id ? null : id),
        tab: "properties",
        open: $.model.mobile,
      }),
    Moved: ($, { id, offset }) => {
      const { blocks } = $.model;
      const index = blocks.findIndex((block) => block.id === id);
      const target = index + offset;
      if (index === -1 || target < 0 || target >= blocks.length) return $.model;
      return $.evolve({
        blocks: () =>
          blocks.toSpliced(index, 1).toSpliced(target, 0, blocks[index]),
      });
    },
    Deleted: ($, { id }) =>
      $.evolve({
        blocks: (blocks) => blocks.filter((block) => block.id !== id),
        selected: (current) => (current === id ? null : current),
      }),
    Edited: ($, { id, patch }) =>
      $.evolve({
        blocks: (blocks) =>
          blocks.map((block) =>
            block.id === id
              ? { ...block, fields: { ...block.fields, ...patch } }
              : block,
          ),
      }),
    Preview: ($) =>
      $.send(
        ToastProvider,
        showToast({
          body: "Demo: a preview of the page would open here",
          uniqueID: "preview",
        }),
      ),
    Publish: ($) =>
      $.send(
        ToastProvider,
        showToast({
          body: "Demo: Page Editor would be published here",
          uniqueID: "publish",
        }),
      ),
  },
  view: (h, model) => {
    const sidebar = panel(h, model);
    const viewport =
      viewports.find((option) => option.value === model.viewport) ??
      viewports[0];
    const canvas = VStack(h, {
      gap: 4,
      xstyle: styles.canvas(viewport.width),
    }).children(
      model.blocks.length === 0
        ? EmptyState(h, {
            title: "No blocks yet",
            description:
              "Add blocks from the sidebar to start building your page",
            icon: Icon(h, { icon: icons.create }),
          })
        : model.blocks.map((block) =>
            ClickableCard(
              h,
              {
                label: `Edit ${block.label}`,
                padding:
                  block.kind === "cards" ||
                  block.kind === "image" ||
                  (block.kind === "text" && !block.fields.heading)
                    ? undefined
                    : 6,
                xstyle:
                  block.id === model.selected ? styles.selected : undefined,
                onPress: Message.Selected({ id: block.id }),
              },
              preview(h, block),
            ).key(String(block.id)),
          ),
    );
    return h.div.children(
      Layout(h, {
        height: "fill",
        xstyle: styles.page,
        header: model.mobile ? sidebar : undefined,
        start: model.mobile ? undefined : sidebar,
        content: LayoutContent(h, { role: "main", padding: 8 }).children(
          canvas,
        ),
      }),
      model.mobile ? customize(h, model) : null,
    );
  },
});
