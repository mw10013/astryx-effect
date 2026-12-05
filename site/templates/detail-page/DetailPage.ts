import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import {
  colorVars,
  durationVars,
  easeVars,
  fontWeightVars,
  radiusVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import { Avatar } from "astryx-effect/Avatar.ts";
import { Badge } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Collapsible } from "astryx-effect/Collapsible.ts";
import { AlertDialog, DialogHeader } from "astryx-effect/Dialog.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
} from "astryx-effect/Layout.ts";
import { Link } from "astryx-effect/Link.ts";
import { List } from "astryx-effect/List.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { ProgressBar } from "astryx-effect/ProgressBar.ts";
import { Section } from "astryx-effect/Section.ts";
import { makeTabList } from "astryx-effect/TabList.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as KitDialog from "effect/ui/kit/Dialog";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  Columns3,
  Flag,
  Funnel,
  Heart,
  SquarePen,
  ThumbsUp,
} from "lucide";

const NARROW_QUERY = "(max-width: 1024px)";
const CONTENT_WIDTH = "1000px";
const PANEL_WIDTH = "320px";
const REFUND_DIALOG_ID = "detail-page-refund";

const PRODUCT_IMAGE =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%20preserveAspectRatio%3D%22xMidYMid%20slice%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28200%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

const PRODUCTS = [
  {
    name: "Solstice Mug",
    details: ["Glaze: Snow", "Finish: Matte"],
    price: 89,
    qty: 1,
  },
  {
    name: "Ember Bowl",
    details: ["Glaze: Sage", "Size: 6 in"],
    price: 42,
    qty: 2,
  },
  {
    name: "Terra Cup",
    details: ["Glaze: Oat", "Size: 14 in"],
    price: 65,
    qty: 1,
  },
  {
    name: "Dawn Plate Set",
    details: ["Glaze: Charcoal", "Capacity: 3 oz"],
    price: 34,
    qty: 3,
  },
  {
    name: "Kiln Salad Bowl",
    details: ["Glaze: Snow", "Height: 8 in"],
    price: 78,
    qty: 1,
  },
];

const SUBTOTAL = PRODUCTS.reduce((sum, p) => sum + p.price * p.qty, 0);
const DISCOUNT = 15;
const SHIPPING = 0;
const TAX_RATE = 0.0825;
const TAX = Math.round((SUBTOTAL - DISCOUNT) * TAX_RATE * 100) / 100;
const TOTAL = SUBTOTAL - DISCOUNT + SHIPPING + TAX;
const fmt = (n: number) => `$${n.toFixed(2)}`;

interface Activity {
  readonly user: string;
  readonly text: string;
  readonly time: string;
  readonly reactions?: number;
  readonly changes?: readonly string[];
}

const ACTIVITY: readonly Activity[] = [
  {
    user: "Jane Doe",
    text: "placed order #1001",
    reactions: 2,
    time: "Feb 23 at 9:12 AM",
  },
  {
    user: "Alex Rivera",
    text: "Customer requested gift wrapping for the mug & plate set. I've added a note to the packing slip — warehouse team should wrap in recycled kraft paper.",
    reactions: 3,
    time: "Feb 23 at 10:45 AM",
  },
  {
    user: "System",
    text: "has several information changes",
    time: "Feb 23 at 11:30 AM",
    changes: [
      "Payment verified via Visa ...7482",
      "Fraud check passed — low risk",
    ],
  },
  {
    user: "Alex Rivera",
    text: "marked order as ready for fulfillment",
    reactions: 1,
    time: "Feb 23 at 2:15 PM",
  },
];

const OrderTab = Schema.Literals([
  "details",
  "invoices",
  "timeline",
  "customer",
  "analysis",
]);
type OrderTab = typeof OrderTab.Type;

const OrderTabList = makeTabList({ value: OrderTab });

const TABS = [
  { value: "details", label: "Details" },
  { value: "invoices", label: "Invoices" },
  { value: "timeline", label: "Timeline" },
] as const;

/** Astryx's `TabMenu label="More"`: the tabs that overflow into a menu. */
const MENU_TABS = [
  { value: "customer", label: "Customer" },
  { value: "analysis", label: "Analysis" },
] as const;

const PanelSection = Schema.Literals(["notes", "customer", "fraud"]);
type PanelSection = typeof PanelSection.Type;

const styles = stylex.create({
  // Anchors the page to the viewport height, as Astryx's `height="fill"`.
  fillViewport: { minHeight: "100dvh" },
  // Astryx's Layout `end` panel inside `contentWidth`: the content and the
  // panel share the centered 1000px frame. The Layout port has no side
  // panels yet, so the row is drawn here.
  middle: { height: "100%", overflow: "auto" },
  row: {
    display: "flex",
    maxWidth: CONTENT_WIDTH,
    marginInline: "auto",
  },
  // Astryx's `LayoutPanel width={320} padding={4}`.
  panel: {
    boxSizing: "border-box",
    flexShrink: 0,
    width: PANEL_WIDTH,
    padding: spacingVars["--spacing-4"],
  },
  // Astryx's `rtlStyles.mirror`, which its package does not export alone.
  mirror: { transform: { default: null, ':is([dir="rtl"] *)': "scaleX(-1)" } },
  // Pulls the rows' inset back so their content lines up with the heading,
  // as Astryx's template does.
  itemsList: { marginInline: -8 },
  // Astryx's `isFullBleed` lines the first tab's text up with the content;
  // here the strip shares its row with the menu tab, so only its start bleeds.
  tabStrip: { marginInlineStart: `calc(-1 * ${spacingVars["--spacing-3"]})` },
  // Astryx's `Thumbnail`: a 64px square picture in an inset border.
  thumbnail: {
    position: "relative",
    width: 64,
    aspectRatio: "1",
    flexShrink: 0,
    borderRadius: radiusVars["--radius-element"],
    overflow: "hidden",
    backgroundColor: colorVars["--color-neutral"],
  },
  thumbnailImage: {
    display: "block",
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
  thumbnailBorder: {
    position: "absolute",
    inset: 0,
    borderRadius: "inherit",
    boxShadow: `inset 0 0 0 1px ${colorVars["--color-border"]}`,
    pointerEvents: "none",
  },
  // Astryx's `TabMenu` trigger, a `size="lg"` tab with a chevron.
  menuTab: {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    flexShrink: 0,
    minHeight: sizeVars["--size-element-lg"],
    paddingInline: spacingVars["--spacing-3"],
    borderWidth: 0,
    borderRadius: radiusVars["--radius-element"],
    backgroundColor: {
      default: "transparent",
      ":hover": colorVars["--color-overlay-hover"],
      ":active": colorVars["--color-overlay-pressed"],
    },
    fontFamily: "inherit",
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-secondary"],
    whiteSpace: "nowrap",
    cursor: "pointer",
    transitionProperty: "color, background-color",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  menuTabSelected: {
    color: colorVars["--color-text-primary"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
  },
  menuTabIndicator: {
    position: "absolute",
    bottom: -1,
    insetInlineStart: spacingVars["--spacing-3"],
    insetInlineEnd: spacingVars["--spacing-3"],
    height: 2,
    borderRadius: radiusVars["--radius-full"],
    backgroundColor: colorVars["--color-accent"],
  },
});

const className = (...styled: readonly (stylex.StyleXStyles | false)[]) =>
  stylex.props(...styled).className ?? "";

const DemoAction = Schema.Literals([
  "restock",
  "edit",
  "fulfill",
  "label",
  "invoice",
  "timeline-filters",
]);

type DemoAction = typeof DemoAction.Type;

// Each action's demo toast, keyed by its `uniqueID`.
const DEMO_TOASTS: Record<DemoAction, string> = {
  restock: "Demo: a restock would be requested for order #1001 here",
  edit: "Demo: the order editor would open here",
  fulfill: `Demo: fulfillment would start for ${String(PRODUCTS.length)} items here`,
  label: "Demo: a shipping label would be created for order #1001 here",
  invoice: "Demo: the invoice would be sent to janedoe@email.com here",
  "timeline-filters": "Demo: timeline filters would open here",
};

const DetailPageMessage = UiSchema.TaggedEnum({
  ChangedViewport: { isNarrow: Schema.Boolean },
  SelectedTab: { value: OrderTab },
  RequestedTabMenu: { open: Schema.Boolean },
  PressedPanelToggle: {},
  ToggledPanelSection: { section: PanelSection, open: Schema.Boolean },
  RequestedRefundDialog: { open: Schema.Boolean },
  ConfirmedRefund: {},
  PressedDemoAction: { action: DemoAction },
  PressedProduct: { index: Schema.Number, name: Schema.String },
});

export const DetailPage = Html.component({
  name: "DetailPage",
  model: Schema.Struct({
    // Narrow first, as Astryx's `useMediaQuery(…, true)`: the server render
    // reads well at every width, and the browser then reports its own.
    isNarrow: Schema.Boolean,
    activeTab: OrderTab,
    isTabMenuOpen: Schema.Boolean,
    isPanelOpen: Schema.Boolean,
    openSections: Schema.Struct({
      notes: Schema.Boolean,
      customer: Schema.Boolean,
      fraud: Schema.Boolean,
    }),
    isRefundDialogOpen: Schema.Boolean,
  }),
  message: DetailPageMessage,
}).make({
  init: () => ({
    isNarrow: true,
    activeTab: "details" as const,
    isTabMenuOpen: false,
    isPanelOpen: true,
    openSections: { notes: true, customer: true, fraud: true },
    isRefundDialogOpen: false,
  }),
  update: {
    ChangedViewport: ($, { isNarrow }) => $.evolve({ isNarrow }),
    SelectedTab: ($, { value }) =>
      $.evolve({ activeTab: value, isTabMenuOpen: false }),
    RequestedTabMenu: ($, { open }) => $.evolve({ isTabMenuOpen: open }),
    PressedPanelToggle: ($) => $.evolve({ isPanelOpen: !$.model.isPanelOpen }),
    ToggledPanelSection: ($, { section, open }) =>
      $.evolve({ openSections: { ...$.model.openSections, [section]: open } }),
    RequestedRefundDialog: ($, { open }) =>
      $.evolve({ isRefundDialogOpen: open }),
    // Demo only: replace this toast with the call that performs the action.
    ConfirmedRefund: ($) =>
      $.evolve({ isRefundDialogOpen: false }).send(
        ToastProvider,
        showToast({
          body: "Demo: the refund would be issued here",
          uniqueID: "refund",
        }),
      ),
    // Demo only: replace this toast with the call that performs the action.
    PressedDemoAction: ($, { action }) =>
      $.send(
        ToastProvider,
        showToast({ body: DEMO_TOASTS[action], uniqueID: action }),
      ),
    // Demo only: replace this toast with the link to the product.
    PressedProduct: ($, { index, name }) =>
      $.send(
        ToastProvider,
        showToast({
          body: `Demo: ${name} would open here`,
          uniqueID: `product-${String(index)}`,
        }),
      ),
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(NARROW_QUERY, (isNarrow) =>
      DetailPageMessage.ChangedViewport({ isNarrow }),
    ),
  ],
  view: (h, model) => {
    const fill = (...children: View.Input<typeof DetailPageMessage.Type>[]) =>
      h.div
        .class(className(...stackItem({ size: "fill" })))
        .children(...children);
    const bullet = () =>
      Text(h, { type: "supporting", color: "secondary" }).children("・");
    const metaItem = (
      ...children: View.Input<typeof DetailPageMessage.Type>[]
    ) =>
      HStack(h, { gap: 1, vAlign: "center" }).children(bullet(), ...children);
    const sectionTitle = (
      title: string,
      badge: View.Input<typeof DetailPageMessage.Type>,
      actions: View.Input<typeof DetailPageMessage.Type>,
    ) =>
      HStack(h, { vAlign: "center", gap: 2, wrap: "wrap" }).children(
        fill(
          HStack(h, { gap: 2, vAlign: "center" }).children(
            Heading(h, { level: 2 }).children(title),
            badge,
          ),
        ),
        HStack(h, { gap: 2 }).children(actions),
      );
    const amountRow = (
      text: string,
      amount: View.Input<typeof DetailPageMessage.Type>,
    ) =>
      HStack(h, {}).children(
        fill(Text(h, { type: "body" }).children(text)),
        amount,
      );

    const actionButtons = [
      Button(h, {
        label: "Restock",
        variant: "secondary",
        onPress: DetailPageMessage.PressedDemoAction({ action: "restock" }),
      }),
      Button(h, {
        label: "Edit",
        variant: "secondary",
        onPress: DetailPageMessage.PressedDemoAction({ action: "edit" }),
      }),
    ];

    const menuTab = MENU_TABS.find(({ value }) => value === model.activeTab);
    const tabMenu = DropdownMenu(h, {
      props: {
        open: model.isTabMenuOpen,
        items: MENU_TABS.map((tab) => ({
          ...tab,
          checked: tab.value === model.activeTab,
        })),
      },
      onEmit: {
        RequestedOpen: () => DetailPageMessage.RequestedTabMenu({ open: true }),
        RequestedClose: () =>
          DetailPageMessage.RequestedTabMenu({ open: false }),
        Picked: ({ value }) =>
          Schema.is(OrderTab)(value)
            ? DetailPageMessage.SelectedTab({ value })
            : undefined,
        Highlighted: () => undefined,
        RequestedQuery: () => undefined,
        Settled: () => undefined,
      },
      items: [
        {
          type: "radio-group",
          label: "More",
          items: MENU_TABS.map(({ value }) => ({ value })),
        },
      ],
      renderTrigger: ({ trigger }) =>
        trigger({
          element: h.button.class(
            className(
              focusOutlineStyles.focusVisible,
              styles.menuTab,
              menuTab !== undefined && styles.menuTabSelected,
            ),
          ),
        }).children(
          menuTab?.label ?? "More",
          Icon(h, { icon: ChevronDown, size: "sm", color: "inherit" }),
          menuTab !== undefined &&
            h.span
              .class(className(styles.menuTabIndicator))
              .attr("aria-hidden", "true"),
        ),
    });

    // The style is Astryx's `contentWidth={1000}`, which the Layout port
    // leaves out.
    const header = LayoutHeader(
      h,
      {
        hasDivider: true,
        padding: 4,
        paddingBlockEnd: 0,
      },
      VStack(h, { gap: 3 }).children(
        HStack(h, { gap: 4, vAlign: "start" }).children(
          fill(
            VStack(h, { gap: 0 }).children(
              Link(
                h,
                { href: "#", color: "secondary" },
                HStack(h, { gap: 1, vAlign: "center" }).children(
                  Icon(h, {
                    icon: ArrowLeft,
                    size: "sm",
                    color: "inherit",
                    xstyle: styles.mirror,
                  }),
                  "All orders",
                ),
              ),
              VStack(h, { gap: 0 }).children(
                Heading(h, { level: 1, maxLines: 1 }).children("#1001"),
                // Wraps on narrow screens rather than hiding items.
                HStack(h, { gap: 1, vAlign: "center", wrap: "wrap" }).children(
                  Text(h, { type: "body", maxLines: 1 }).children(
                    `${String(PRODUCTS.length)} ordered items`,
                  ),
                  metaItem(
                    Avatar(h, {
                      key: "customer",
                      name: "Jane Doe",
                      size: "sm",
                    }),
                    Text(h, { type: "body", maxLines: 1 }).children("Jane Doe"),
                  ),
                  metaItem(
                    Badge(h, { variant: "warning", label: "Unfulfilled" }),
                  ),
                  metaItem(
                    Icon(h, { icon: Calendar, size: "sm", color: "secondary" }),
                    Text(h, { type: "body", maxLines: 1 }).children(
                      "02/23/2026",
                    ),
                  ),
                  metaItem(
                    Icon(h, { icon: Flag, size: "sm", color: "secondary" }),
                    Text(h, { type: "body", maxLines: 1 }).children(
                      "Needs attention",
                    ),
                  ),
                  metaItem(
                    Link(h, { href: "#", color: "secondary" }, "See all"),
                  ),
                ),
              ),
            ),
          ),
          !model.isNarrow && HStack(h, { gap: 2 }).children(actionButtons),
        ),
        // Narrow: the actions drop below the metadata as a full-width row.
        model.isNarrow &&
          HStack(h, { gap: 2 }).children(
            actionButtons.map((button) =>
              fill(VStack(h, { hAlign: "stretch" }).children(button)),
            ),
          ),
        HStack(h, { vAlign: "center" }).children(
          fill(
            HStack(h, { gap: 0.5, vAlign: "center" }).children(
              OrderTabList(
                h,
                {
                  "aria-label": "Order",
                  size: "lg",
                  xstyle: styles.tabStrip,
                  props: { value: model.activeTab },
                  onEmit: {
                    Selected: ({ value }) =>
                      DetailPageMessage.SelectedTab({ value }),
                  },
                },
                TABS,
              ),
              tabMenu,
            ),
          ),
          !model.isNarrow &&
            Button(h, {
              label: model.isPanelOpen ? "Hide panel" : "Show panel",
              variant: "ghost",
              size: "md",
              icon: Icon(h, { icon: Columns3, size: "sm" }),
              isIconOnly: true,
              onPress: DetailPageMessage.PressedPanelToggle(),
            }),
        ),
      ),
    ).style({ "--layout-content-width": CONTENT_WIDTH });

    const items = Section(
      h,
      {},
      VStack(h, { gap: 4 }).children(
        sectionTitle(
          "Items",
          Badge(h, { variant: "warning", label: "Unfulfilled" }),
          [
            Button(h, {
              label: "Fulfill item",
              variant: "ghost",
              onPress: DetailPageMessage.PressedDemoAction({
                action: "fulfill",
              }),
            }),
            Button(h, {
              label: "Create label",
              variant: "secondary",
              onPress: DetailPageMessage.PressedDemoAction({ action: "label" }),
            }),
          ],
        ),
        List(
          h,
          { density: "spacious", xstyle: styles.itemsList },
          PRODUCTS.map((product, index) => ({
            label: product.name,
            onPress: DetailPageMessage.PressedProduct({
              index,
              name: product.name,
            }),
            description: VStack(h, { gap: 0 }).children(
              product.details.map((line) =>
                Text(h, { type: "supporting", color: "secondary" }).children(
                  line,
                ),
              ),
            ),
            startContent: h.div
              .class(className(styles.thumbnail))
              .attr("role", "group")
              .attr("aria-label", product.name)
              .children(
                h.img
                  .attr("src", PRODUCT_IMAGE)
                  .attr("alt", product.name)
                  .class(className(styles.thumbnailImage)),
                h.div.class(className(styles.thumbnailBorder)),
              ),
            endContent: VStack(h, { gap: 0, hAlign: "end" }).children(
              Text(h, { type: "body", weight: "bold", maxLines: 1 }).children(
                fmt(product.price * product.qty),
              ),
              Text(h, {
                type: "supporting",
                color: "secondary",
                maxLines: 1,
              }).children(`${fmt(product.price)} × ${String(product.qty)}`),
            ),
          })),
        ),
      ),
    );

    const invoice = Section(
      h,
      {},
      VStack(h, { gap: 4 }).children(
        sectionTitle(
          "Invoice",
          Badge(h, { variant: "success", label: "Paid" }),
          [
            Button(h, {
              label: "Refund",
              variant: "ghost",
              element: KitDialog.DialogTrigger(h, {
                props: {
                  open: model.isRefundDialogOpen,
                  popupId: REFUND_DIALOG_ID,
                },
                onPress: DetailPageMessage.RequestedRefundDialog({
                  open: true,
                }),
              }),
            }),
            Button(h, {
              label: "Send Invoice",
              variant: "secondary",
              onPress: DetailPageMessage.PressedDemoAction({
                action: "invoice",
              }),
            }),
          ],
        ),
        MetadataList(h, {}, [
          {
            label: "Subtotal",
            children: amountRow(
              `${String(PRODUCTS.length)} items`,
              Text(h, { type: "body" }).children(fmt(SUBTOTAL)),
            ),
          },
          {
            label: "Discount",
            children: amountRow(
              "New customer code: NEW15",
              Text(h, { type: "body" }).children(`− ${fmt(DISCOUNT)}`),
            ),
          },
          {
            label: "Shipping",
            children: amountRow(
              "Free shipping (0.0lbs) USPS",
              Text(h, { type: "body" }).children(fmt(SHIPPING)),
            ),
          },
          {
            label: "Tax",
            children: amountRow(
              "Sales tax (8.25%)",
              Text(h, { type: "body" }).children(fmt(TAX)),
            ),
          },
          {
            label: "Total",
            children: amountRow(
              "",
              Text(h, { type: "body", weight: "bold" }).children(fmt(TOTAL)),
            ),
          },
        ]),
        Divider(h),
        MetadataList(h, {}, [
          {
            label: "Paid by customer",
            children: amountRow(
              "Visa ...7482",
              Text(h, { type: "body" }).children(fmt(TOTAL)),
            ),
          },
        ]),
        // Astryx's `useImperativeAlertDialog`, composed from the AlertDialog
        // port: confirming closes it, as there is no refund to issue.
        AlertDialog(
          h,
          {
            props: { open: model.isRefundDialogOpen, id: REFUND_DIALOG_ID },
            onEmit: {
              RequestedOpen: () =>
                DetailPageMessage.RequestedRefundDialog({ open: true }),
              RequestedClose: () =>
                DetailPageMessage.RequestedRefundDialog({ open: false }),
              Settled: () => undefined,
            },
          },
          (dialog) =>
            Layout(h, {
              header: DialogHeader(h, dialog, { title: "Refund this order?" }),
              content: LayoutContent(h).children(
                "This demo won't refund anything.",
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
                    label: "Refund",
                    variant: "primary",
                    onPress: DetailPageMessage.ConfirmedRefund(),
                  }),
                ),
              ),
            }),
        ),
      ),
    );

    const timeline = Section(
      h,
      {},
      VStack(h, { gap: 4 }).children(
        HStack(h, { vAlign: "center" }).children(
          fill(Heading(h, { level: 2 }).children("Timeline")),
          Button(h, {
            label: "Filters",
            variant: "ghost",
            icon: Icon(h, { icon: Funnel }),
            isIconOnly: true,
            onPress: DetailPageMessage.PressedDemoAction({
              action: "timeline-filters",
            }),
          }),
        ),
        VStack(h, { gap: 4 }).children(
          ACTIVITY.map((item, index) =>
            HStack(h, { gap: 3, vAlign: "start" }).children(
              Avatar(h, {
                key: `activity-${String(index)}`,
                name: item.user,
                size: "md",
              }),
              fill(
                VStack(h, { gap: 2 }).children(
                  Card(h, { variant: "muted", padding: 3 }).children(
                    VStack(h, { gap: 1 }).children(
                      Text(h, { type: "body", weight: "bold" }).children(
                        item.user,
                      ),
                      Text(h, { type: "body" }).children(item.text),
                      item.changes !== undefined &&
                        VStack(h, { gap: 1 }).children(
                          item.changes.map((change) =>
                            HStack(h, { gap: 2, vAlign: "center" }).children(
                              Icon(h, {
                                icon: SquarePen,
                                size: "sm",
                                color: "secondary",
                              }),
                              Text(h, {
                                type: "supporting",
                                color: "secondary",
                              }).children(change),
                            ),
                          ),
                        ),
                    ),
                  ),
                  HStack(h, { gap: 3, vAlign: "center" }).children(
                    HStack(h, { gap: 1, vAlign: "center" }).children(
                      Icon(h, {
                        icon: ThumbsUp,
                        size: "xsm",
                        color: "secondary",
                      }),
                      Icon(h, { icon: Heart, size: "xsm", color: "secondary" }),
                      Text(h, {
                        type: "supporting",
                        color: "secondary",
                      }).children(
                        item.reactions === undefined
                          ? null
                          : String(item.reactions),
                      ),
                    ),
                    Text(h, {
                      type: "supporting",
                      color: "secondary",
                    }).children("Like"),
                    bullet(),
                    Text(h, {
                      type: "supporting",
                      color: "secondary",
                    }).children("Reply"),
                    bullet(),
                    Text(h, {
                      type: "supporting",
                      color: "secondary",
                    }).children(item.time),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );

    // Under the narrow layout's "Order details" heading the sections sit a
    // level deeper.
    const panelContent = (sectionLevel: 2 | 3) => {
      const collapsible = (
        section: PanelSection,
        title: string,
        children: View.Input<typeof DetailPageMessage.Type>,
      ) =>
        Collapsible(h, {
          key: section,
          props: { open: model.openSections[section] },
          onEmit: {
            Toggled: ({ open }) =>
              DetailPageMessage.ToggledPanelSection({ section, open }),
            Settled: () => undefined,
          },
          trigger: Heading(h, {
            level: 4,
            accessibilityLevel: sectionLevel,
          }).children(title),
          children,
        });
      return VStack(h, { gap: 4 }).children(
        collapsible(
          "notes",
          "Notes",
          Text(h, { type: "body" }).children(
            "Customer is a repeat buyer — 3rd order this quarter. Prefers snow and oat glazes. Requested gift wrapping for the mug set. Ships to a residential address in CA. ",
            Link(h, { href: "#", color: "secondary" }, "Show more"),
          ),
        ),
        collapsible(
          "customer",
          "Customer",
          MetadataList(h, {}, [
            { label: "Name", children: "Jane Doe" },
            { label: "Address", children: "321 Smith Road, CA 38238" },
            { label: "Phone", children: "234-" },
            { label: "Email", children: "janedoe@email.com" },
            { label: "Billing Address", children: "Same as shipping address" },
          ]),
        ),
        collapsible(
          "fraud",
          "Fraud Analysis",
          VStack(h, { gap: 1 }).children(
            ProgressBar(h, {
              label: "Risk level",
              isLabelHidden: true,
              variant: "success",
              props: { value: 15 },
            }),
            Text(h, { type: "body" }).children("Recommendation: Fulfill order"),
            Text(h, { type: "body" }).children(
              "There is a low chance that you will receive a chargeback on this order.",
            ),
          ),
        ),
      );
    };

    const content = fill(
      LayoutContent(h, { role: "main", isScrollable: false }).children(
        VStack(h, { gap: 4 }).children(
          items,
          invoice,
          timeline,
          // Narrow: the order details follow the main column.
          model.isNarrow &&
            VStack(h, { gap: 4 }).children(
              Heading(h, { level: 2 }).children("Order details"),
              panelContent(3),
            ),
        ),
      ),
    );

    return Layout(h, {
      height: "fill",
      xstyle: styles.fillViewport,
      header,
      content: h.div
        .class(className(styles.middle))
        .children(
          h.div
            .class(className(styles.row))
            .children(
              content,
              !model.isNarrow &&
                model.isPanelOpen &&
                h.div
                  .class(className(styles.panel))
                  .attr("role", "complementary")
                  .children(panelContent(2)),
            ),
        ),
    });
  },
});
