// Copyright (c) Meta Platforms, Inc. and affiliates.
// Store content from Astryx 0.7.35 templates/pages/theme-showcase/page.tsx.

import { AppShell } from "astryx-effect/AppShell.ts";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Badge } from "astryx-effect/Badge.ts";
import { Banner } from "astryx-effect/Banner.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Center } from "astryx-effect/Center.ts";
import {
  ChatComposer,
  ChatDraft,
  emptyDraft,
  fromText,
} from "astryx-effect/ChatComposer.ts";
import { ChatLayout } from "astryx-effect/ChatLayout.ts";
import { ChatMessage } from "astryx-effect/ChatMessage.ts";
import { ChatMessageBubble } from "astryx-effect/ChatMessageBubble.ts";
import { ChatMessageList } from "astryx-effect/ChatMessageList.ts";
import { ScrollChatToEnd } from "astryx-effect/ChatStreamScroll.ts";
import { ChatSystemMessage } from "astryx-effect/ChatSystemMessage.ts";
import { CheckboxInput } from "astryx-effect/CheckboxInput.ts";
import { Dialog } from "astryx-effect/Dialog.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Item } from "astryx-effect/Item.ts";
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
} from "astryx-effect/Layout.ts";
import { Link } from "astryx-effect/Link.ts";
import { NumberInput } from "astryx-effect/NumberInput.ts";
import { RadioList } from "astryx-effect/RadioList.ts";
import { ScrollableArea } from "astryx-effect/ScrollableArea.ts";
import { Section } from "astryx-effect/Section.ts";
import { SelectableCard } from "astryx-effect/SelectableCard.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { TopNav } from "astryx-effect/TopNav.ts";
import { TopNavHeading } from "astryx-effect/TopNavHeading.ts";
import { TopNavItem } from "astryx-effect/TopNavItem.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Banknote,
  CreditCard,
  Download,
  Lock,
  Mic,
  Plus,
  Search,
  ShoppingBag,
  Smartphone,
  User,
  Wallet,
  X,
} from "lucide-static";

import { Inventory } from "./Inventory.ts";

const products = [
  [
    "Minimalist Watch",
    "Clean design meets everyday durability.",
    "New",
    "blue",
    "Watch",
  ],
  [
    "Wireless Headphones",
    "Immersive sound, all-day comfort.",
    "Popular",
    "green",
    "Headphones",
  ],
  [
    "Canvas Backpack",
    "Water-resistant canvas with a quiet, modern profile.",
    "Limited",
    "yellow",
    "Backpack",
  ],
] as const;

const ProductMessage = UiSchema.TaggedEnum({
  Changed: { value: Schema.NullOr(Schema.Number) },
  Added: {},
});

const Product = Html.component({
  name: "Product",
  model: Schema.Struct({
    quantity: Schema.NullOr(Schema.Number),
    added: Schema.Boolean,
  }),
  props: Schema.Struct({ index: Schema.Number }),
  message: ProductMessage,
}).make({
  init: () => ({ quantity: 1, added: false }),
  update: {
    Changed: ($, { value }) => $.evolve({ quantity: value, added: false }),
    Added: ($) => $.evolve({ added: true }),
  },
  view: (h, model) => {
    const [name, description, label, variant, image] = products[h.props.index];
    const change = ({ value }: { value: number | null }) =>
      ProductMessage.Changed({ value });
    return Card(h, { padding: 0, height: "100%" }).children(
      VStack(h, { height: "100%", gap: 0 }).children(
        AspectRatio(
          h,
          { ratio: 1, fit: "cover" },
          h.img.attrs({
            src: `/template-assets/Neutral-${image}.png`,
            alt: name,
          }),
        ),
        VStack(h, { padding: 4, gap: 2, hAlign: "center" })
          .style({ flex: "1" })
          .children(
            Badge(h, { label, variant }),
            Heading(h, { level: 2, justify: "center" }).children(name),
            Text(h, {
              type: "supporting",
              color: "secondary",
              justify: "center",
              display: "block",
            })
              .style({ flex: "1" })
              .children(description),
            HStack(h, {
              gap: 2,
              vAlign: "center",
              hAlign: "center",
              wrap: "wrap",
              width: "100%",
            }).children(
              VStack(h, { width: 72 }).children(
                NumberInput(h, {
                  key: "quantity",
                  label: "Quantity",
                  isLabelHidden: true,
                  size: "sm",
                  props: { value: model.quantity, min: 1, max: 99 },
                  onEmit: { Updated: change, Committed: change },
                }),
              ),
              Button(h, {
                label: model.added ? "Added to cart" : "Add to cart",
                variant: "secondary",
                size: "sm",
                onPress: ProductMessage.Added(),
              }),
            ),
          ),
      ),
    );
  },
});

const Field = Schema.Literals([
  "email",
  "login",
  "shipping",
  "payment",
  "country",
]);

const Secret = Schema.Redacted(Schema.String);
const SecretField = Schema.Literals(["card", "cvc", "expiry", "password"]);
const Model = Schema.Struct({
  mobile: Schema.Boolean,
  open: Schema.Boolean,
  save: Schema.Boolean,
  preview: Schema.Boolean,
  email: Schema.String,
  card: Secret,
  expiry: Secret,
  cvc: Secret,
  login: Schema.String,
  password: Secret,
  shipping: Schema.String,
  payment: Schema.String,
  country: Schema.String,
  draft: ChatDraft,
  revision: Schema.Number,
  messages: Schema.Array(Schema.String),
});
type Model = typeof Model.Type;

const Message = UiSchema.TaggedEnum({
  Screen: { mobile: Schema.Boolean },
  SignIn: { open: Schema.Boolean },
  ChangedSecret: { field: SecretField, value: Secret },
  Changed: { field: Field, value: Schema.String },
  Saved: { save: Schema.Boolean },
  Paid: {},
  Edited: { draft: ChatDraft, revision: Schema.Number },
  Asked: { question: Schema.String },
  Sent: { text: Schema.String },
  Demo: { body: Schema.String },
});
type H = Html.H<typeof Message.Type>;

const icon = (h: H, source: string, size: "sm" | "md" = "sm") =>
  Icon(h, { icon: svg(source), size });
const close = Message.SignIn({ open: false });

const input = (
  h: H,
  m: Model,
  field: "login" | "email" | typeof SecretField.Type,
  label: string,
  placeholder: string,
) =>
  TextInput(h, {
    key: field,
    label,
    placeholder,
    size: field === "password" || field === "login" ? "md" : "lg",
    type: field === "password" ? "password" : "text",
    startIcon: field === "card" && !m.mobile ? svg(CreditCard) : undefined,
    props: {
      value:
        field === "login" || field === "email"
          ? m[field]
          : Redacted.value(m[field]),
    },
    onUpdate: ({ value }) =>
      field === "login" || field === "email"
        ? Message.Changed({ field, value })
        : Message.ChangedSecret({ field, value: Redacted.make(value) }),
  });

const signIn = (h: H, m: Model) =>
  Dialog(
    h,
    {
      width: 400,
      padding: 0,
      props: { open: m.open },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => close,
        Settled: () => undefined,
      },
    },
    (dialog) =>
      Layout(h, {
        header: LayoutHeader(
          h,
          {},
          HStack(h, { hAlign: "between", vAlign: "center" }).children(
            dialog.title(Heading(h, { level: 2 })).children("Sign in"),
            Button(h, {
              label: "Close",
              variant: "ghost",
              isIconOnly: true,
              icon: icon(h, X),
              element: dialog.close(h.button),
            }),
          ),
        ),
        content: LayoutContent(h, {}).children(
          VStack(h, { gap: 4 }).children(
            input(h, m, "login", "Email", "you@studio.com"),
            input(h, m, "password", "Password", ""),
          ),
        ),
        footer: LayoutFooter(
          h,
          {},
          HStack(h, { gap: 2, hAlign: "end" }).children(
            Button(h, {
              label: "Cancel",
              variant: "secondary",
              onPress: close,
            }),
            Button(h, { label: "Sign in", variant: "primary", onPress: close }),
          ),
        ),
      }),
  );

const checkout = (h: H, m: Model) =>
  Card(h, { padding: m.mobile ? 4 : 5, height: "100%" }).children(
    VStack(h, { gap: 4 }).children(
      Heading(h, { level: 2 }).children("Checkout"),
      VStack(h, { gap: 3 }).children(
        input(h, m, "email", "Email", "you@studio.com"),
        RadioList(
          h,
          {
            key: "shipping",
            label: "Shipping method",
            description:
              "Delivery time may vary based on location and availability.",
            props: { value: m.shipping },
            onEmit: {
              Picked: ({ value }) =>
                Message.Changed({ field: "shipping", value }),
            },
          },
          (
            [
              ["Economy", "5–7", "12"],
              ["Standard", "3–5", "16"],
              ["Express", "1–2", "24"],
            ] as const
          ).map(([name, days, price]) => ({
            label: `${name} Shipping`,
            value: name,
            description: `Delivered in ${days} business days`,
            endContent: Text(h, { type: "body", weight: "bold" }).children(
              `$${price}.00`,
            ),
          })),
        ),
        VStack(h, { gap: 2 }).children(
          Text(h, { type: "supporting", weight: "bold" }).children(
            "Payment method",
          ),
          Grid(h, {
            columns: { minWidth: 80, max: m.mobile ? 1 : 3 },
            gap: 2,
          }).children(
            (
              [
                ["Card", CreditCard],
                ["Apple Pay", Smartphone],
                ["Google Pay", Wallet],
              ] as const
            ).map(([name, glyph]) =>
              SelectableCard(
                h,
                {
                  key: name,
                  label: `Pay with ${name}`,
                  padding: 3,
                  props: { checked: m.payment === name },
                  onEmit: {
                    Toggled: () =>
                      Message.Changed({ field: "payment", value: name }),
                  },
                },
                VStack(h, { gap: 1, hAlign: "center" }).children(
                  icon(h, glyph, "md"),
                  Text(h, {
                    type: "supporting",
                    weight: "bold",
                    justify: "center",
                  }).children(name),
                ),
              ),
            ),
          ),
        ),
        input(h, m, "card", "Card number", "1234 1234 1234 1234"),
        Grid(h, {
          columns: { minWidth: 90, max: m.mobile ? 1 : 2 },
          gap: 2,
        }).children(
          input(h, m, "expiry", "Expiry", "MM / YY"),
          input(h, m, "cvc", "CVC", "123"),
        ),
        Selector(h, {
          key: "country",
          label: "Country",
          size: "lg",
          props: {
            value: m.country,
            items: [
              "United States",
              "Canada",
              "United Kingdom",
              "Germany",
              "Japan",
              "Australia",
            ].map((label) => ({ label, value: label })),
          },
          onEmit: {
            Picked: ({ value }) =>
              typeof value === "string"
                ? Message.Changed({ field: "country", value })
                : undefined,
          },
        }),
      ),
      CheckboxInput(h, {
        key: "save",
        label: "Securely save my information for 1-click checkout",
        description: "Pay faster on Studio and everywhere Link is accepted.",
        props: { checked: m.save },
        onEmit: { Toggled: ({ checked }) => Message.Saved({ save: checked }) },
      }),
      m.preview &&
        Banner(h, {
          status: "info",
          title: "Payment preview only",
          description: "No payment is submitted or saved.",
        }),
      Button(h, {
        variant: "primary",
        size: "lg",
        label: "Pay now",
        icon: icon(h, Lock),
        onPress: Message.Paid(),
      }),
    ),
  );

const messagesRef = Html.ref("StudioAI.messages", "div");

const chat = (h: H, m: Model) => {
  const demo = (label: string, glyph: string, body: string) =>
    Button(h, {
      label,
      variant: "ghost",
      size: "sm",
      isIconOnly: true,
      icon: icon(h, glyph),
      onPress: Message.Demo({ body: `Demo: ${body}` }),
    });
  const user = (text: string) =>
    ChatMessage(
      h,
      { sender: "user" },
      ChatMessageBubble(h, { variant: "filled" }, text),
    );
  const amount = (text: string) =>
    Text(h, { type: "body", weight: "bold" }).children(text);
  const composer = VStack(h, { gap: 2 }).children(
    HStack(h, { gap: 1, hAlign: "center", wrap: "wrap" }).children(
      ["Reschedule delivery", "Update shipping address", "Start a return"].map(
        (question) =>
          Button(h, {
            label: question,
            variant: "secondary",
            size: "sm",
            onPress: Message.Asked({ question }),
          }),
      ),
    ),
    ChatComposer(h, {
      label: "Ask Studio AI",
      placeholder: "Ask Studio AI…",
      props: { draft: m.draft, revision: m.revision },
      onEmit: {
        Edited: ({ draft, revision }) => Message.Edited({ draft, revision }),
        Submitted: ({ text }) => Message.Sent({ text }),
        Stopped: () => undefined,
        Queried: () => undefined,
        AddedFiles: () => undefined,
        RejectedFiles: () => undefined,
        PastedText: () => undefined,
        AcceptedSuggestion: () => undefined,
      },
      footerActions: () =>
        demo("Attach", Plus, "a file picker would open here"),
      sendActions: demo("Voice input", Mic, "voice input would start here"),
    }),
  );
  const conversation = ChatMessageList(h, { label: "Studio AI conversation" }, [
    ChatSystemMessage(h, {}, "Today"),
    user("Where’s my order?"),
    ChatMessage(
      h,
      { sender: "assistant" },
      VStack(h, { gap: 3 }).children(
        Text(h, { type: "body" }).children(
          "Your order #1043 — the Minimalist Watch and Linen Throw — shipped this morning from the Aisle 3 warehouse and is currently in transit with UPS. It’s on track to arrive at your address by end of day tomorrow.",
        ),
        Text(h, { type: "body" }).children(
          "Let me know if you’d like to reschedule the delivery, redirect it to a pickup point, or start a return once it arrives.",
        ),
      ),
    ),
    user("Can you show me the full details?"),
    ChatMessage(
      h,
      { sender: "assistant" },
      VStack(h, { gap: 3 }).children(
        Text(h, { type: "body" }).children(
          "Here’s everything I have on order #1043:",
        ),
        Card(h, { padding: 3 }).children(
          VStack(h, { gap: 1 }).children(
            Item(h, {
              label: "Items",
              description: "Minimalist Watch · Linen Throw",
              endContent: amount("$248"),
            }),
            Item(h, {
              label: "Shipping",
              description: "UPS Ground",
              endContent: amount("$12"),
            }),
            Item(h, {
              label: "Estimated arrival",
              description: "Tomorrow by 8pm",
              endContent: Badge(h, {
                variant: "green",
                label: "On time",
              }),
            }),
            Item(h, {
              label: "Tracking",
              description: "UPS 1Z 999 AA1 0123 4567 84",
              endContent: Link(h, { href: "#" }, "Track"),
            }),
          ),
        ),
      ),
    ),
    ...m.messages.map(user),
  ]);
  return Card(h, { padding: 0, height: "100%" }).children(
    Layout(h, {
      height: "fill",
      padding: 4,
      header: LayoutHeader(
        h,
        { hasDivider: true },
        HStack(h, { hAlign: "between", vAlign: "center", gap: 3 }).children(
          Heading(h, { level: 2 }).children("Studio AI"),
          HStack(h, { gap: 1 }).children(
            demo(
              "Export conversation",
              Download,
              "the conversation would export here",
            ),
            demo("Close chat", X, "the chat would close here"),
          ),
        ),
      ),
      content: LayoutContent(h, { padding: 0, isScrollable: false }).children(
        VStack(h, { height: "100%" }).children(
          ChatLayout(h, { messagesRef, composer }, conversation),
        ),
      ),
    }),
  );
};

const revenue = (h: H, mobile: boolean) =>
  Card(h, { padding: 5, height: "100%" }).children(
    VStack(h, { gap: 4 }).children(
      Heading(h, { level: 2 }).children("Revenue"),
      Grid(h, {
        columns: { minWidth: 80, max: mobile ? 1 : 2 },
        gap: 3,
      }).children(
        (
          [
            ["18K", "Monthly revenue"],
            ["+12%", "Order growth"],
          ] as const
        ).map(([value, label]) =>
          VStack(h, { gap: 0 }).children(
            Text(h, {
              type: "large",
              weight: "bold",
              hasTabularNumbers: true,
            }).children(value),
            Text(h, { type: "supporting", color: "secondary" }).children(label),
          ),
        ),
      ),
      Divider(h, { variant: "subtle" }),
      HStack(h, { hAlign: "between", vAlign: "center" }).children(
        Heading(h, { level: 3 }).children("Activity"),
        Link(h, { href: "#" }, "See all"),
      ),
      ScrollableArea(
        h,
        { label: "Recent order activity", height: "100%" },
        VStack(h, { gap: 1 }).children(
          (
            [
              ["1043", "Placed · 1:59 pm", "+$248"],
              ["1041", "Refunded · 12:40 pm", "−$89"],
              ["1040", "Placed · 10:30 am", "+$156"],
              ["1038", "Placed · 9:11 am", "+$412"],
              ["1037", "Placed · 8:42 am", "+$95"],
            ] as const
          ).map(([id, description, amount]) =>
            Item(h, {
              href: "#",
              label: `Order #${id}`,
              description,
              startContent: Center(h, { width: 32, height: 32 }).children(
                icon(h, amount.startsWith("−") ? Banknote : ShoppingBag, "md"),
              ),
              endContent: Text(h, {
                type: "body",
                weight: "bold",
                color: amount.startsWith("−") ? "secondary" : "primary",
              }).children(amount),
            }),
          ),
        ),
      ),
    ),
  );

export const ThemeShowcase = Html.component({
  name: "ThemeShowcase",
  model: Model,
  message: Message,
  restore: false,
}).make({
  init: () => ({
    open: false,
    mobile: false,
    save: true,
    preview: false,
    email: "",
    card: Redacted.make(""),
    expiry: Redacted.make(""),
    cvc: Redacted.make(""),
    login: "",
    password: Redacted.make(""),
    shipping: "Economy",
    payment: "Card",
    country: "United States",
    draft: emptyDraft,
    revision: 0,
    messages: [],
  }),
  subscriptions: () => [
    HtmlSubscription.onMediaQuery("(max-width: 767px)", (mobile) =>
      Message.Screen({ mobile }),
    ),
  ],
  update: {
    Screen: ($, { mobile }) => $.evolve({ mobile }),
    SignIn: ($, { open }) =>
      $.evolve({ open, login: "", password: Redacted.make("") }),
    ChangedSecret: ($, { field, value }) => $.evolve({ [field]: value }),
    Changed: ($, { field, value }) => $.evolve({ [field]: value }),
    Saved: ($, { save }) => $.evolve({ save }),
    Paid: ($) => $.evolve({ preview: true }),
    Edited: ($, { draft, revision }) => $.evolve({ draft, revision }),
    Asked: ($, { question }) => $.evolve({ draft: fromText(question) }),
    Sent: ($, { text }) =>
      $.evolve({
        draft: emptyDraft,
        messages: [...$.model.messages, text],
      }).run(ScrollChatToEnd.make({ ref: messagesRef })),
    Demo: ($, { body }) =>
      $.send(ToastProvider, showToast({ body, uniqueID: body })),
  },
  view: (h, m) =>
    AppShell(h, {
      height: "auto",
      variant: "surface",
      contentPadding: 0,
      topNav: (renderMode) =>
        TopNav(h, {
          renderMode,
          label: "Theme preview navigation",
          heading: TopNavHeading(h, { heading: "Studio" }),
          centerContent: m.mobile
            ? undefined
            : ["Shop", "New In", "Stories", "Help"].map((label) =>
                TopNavItem(h, {
                  label,
                  href: "#",
                  isSelected: label === "Shop",
                  renderMode,
                }),
              ),
          endContent: HStack(h, { gap: 2, vAlign: "center" }).children(
            HStack(h, { gap: 1 }).children(
              (
                [
                  ["Search", Search],
                  ["Account", User],
                  ["Cart", ShoppingBag],
                ] as const
              ).map(([label, glyph]) =>
                Button(h, {
                  label,
                  variant: "ghost",
                  isIconOnly: true,
                  icon: icon(h, glyph, "md"),
                  href: "#",
                }),
              ),
            ),
            Button(h, {
              label: "Sign in",
              variant: "primary",
              onPress: Message.SignIn({ open: true }),
            }),
          ),
        }),
      children: VStack(h, { gap: 0 }).children(
        signIn(h, m),
        Section(
          h,
          { padding: 6, variant: "transparent" },
          Center(h, {}).children(
            VStack(h, { gap: 10, width: "100%", maxWidth: 880 }).children(
              Center(h, {}).children(
                VStack(h, { gap: 4, hAlign: "center", maxWidth: 560 }).children(
                  Heading(h, {
                    level: 1,
                    type: "display-2",
                    color: "accent",
                    justify: "center",
                  }).children(
                    ["Little joys,", "everywhere you go"].map((line) =>
                      Text(h, { type: "inherit", display: "block" }).children(
                        line,
                      ),
                    ),
                  ),
                  Text(h, {
                    type: "body",
                    color: "secondary",
                    justify: "center",
                  }).children(
                    "We believe the smallest details are the ones that matter most. Turn an ordinary day into something worth remembering.",
                  ),
                ),
              ),
              Grid(h, { columns: { minWidth: 200, max: 3 }, gap: 4 }).children(
                products.map(([key], index) =>
                  Product(h, { key, props: { index } }),
                ),
              ),
            ),
          ),
        ),
        Section(
          h,
          { padding: 6, variant: "transparent" },
          VStack(h, { gap: 8 }).children(
            HStack(h, { gap: 4, wrap: "wrap" }).children(
              h.div
                .style({ flex: "1 1 300px", minWidth: "0" })
                .children(checkout(h, m)),
              h.div
                .style({ flex: "2 1 520px", minWidth: "0", height: "840px" })
                .children(chat(h, m)),
            ),
            HStack(h, { gap: 4, wrap: "wrap" }).children(
              h.div
                .style({ flex: m.mobile ? "1 1 100%" : "1", minWidth: "0" })
                .children(Inventory(h, {})),
              VStack(h, { width: m.mobile ? "100%" : 264 }).children(
                revenue(h, m.mobile),
              ),
            ),
          ),
        ),
      ),
    }),
});
