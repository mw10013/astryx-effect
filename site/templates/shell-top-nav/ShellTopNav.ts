import * as stylex from "@stylexjs/stylex";
import { AppShell } from "astryx-effect/AppShell.ts";
import { Badge } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { NavIcon } from "astryx-effect/NavIcon.ts";
import { Stack } from "astryx-effect/Stack.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import { TopNav, type TopNavRenderMode } from "astryx-effect/TopNav.ts";
import { TopNavHeading } from "astryx-effect/TopNavHeading.ts";
import { TopNavItem } from "astryx-effect/TopNavItem.ts";
import {
  TopNavMegaMenu,
  type TopNavMegaMenuPanel,
} from "astryx-effect/TopNavMegaMenu.ts";
import { TopNavMegaMenuFeaturedCard } from "astryx-effect/TopNavMegaMenuFeaturedCard.ts";
import { TopNavMegaMenuItem } from "astryx-effect/TopNavMegaMenuItem.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Cloud as CloudSvg,
  Flame as FlameSvg,
  Gift as GiftSvg,
  Globe as GlobeSvg,
  House as HouseSvg,
  Moon as MoonSvg,
  Search as SearchSvg,
  ShoppingBag as ShoppingBagSvg,
  ShoppingCart as ShoppingCartSvg,
  Smile as SmileSvg,
  Sparkles as SparklesSvg,
  Star as StarSvg,
  Sun as SunSvg,
  SwatchBook as SwatchBookSvg,
  Tag as TagSvg,
  TicketPercent as TicketPercentSvg,
  Zap as ZapSvg,
} from "lucide-static";

const Cloud = svg(CloudSvg);
const Flame = svg(FlameSvg);
const Gift = svg(GiftSvg);
const Globe = svg(GlobeSvg);
const House = svg(HouseSvg);
const Moon = svg(MoonSvg);
const Search = svg(SearchSvg);
const ShoppingBag = svg(ShoppingBagSvg);
const ShoppingCart = svg(ShoppingCartSvg);
const Smile = svg(SmileSvg);
const Sparkles = svg(SparklesSvg);
const Star = svg(StarSvg);
const Sun = svg(SunSvg);
const SwatchBook = svg(SwatchBookSvg);
const Tag = svg(TagSvg);
const TicketPercent = svg(TicketPercentSvg);
const Zap = svg(ZapSvg);

const styles = stylex.create({
  cappedToPreview: { maxHeight: "100%" },
  contentMax: { maxWidth: 1100, marginInline: "auto" },
  // Both panels are the same size, so the switch from one to the other
  // doesn't resize them.
  megaItems: { gridColumn: "1 / -1", width: 520 },
  megaFeatured: { width: 240 },
});

interface MegaItem {
  readonly name: string;
  readonly tagline: string;
  readonly icon: Glyph;
}

const SHOP_ITEMS: readonly MegaItem[] = [
  { name: "New Arrivals", tagline: "The latest drops", icon: Sparkles },
  { name: "Womenswear", tagline: "Dresses, knitwear & more", icon: SwatchBook },
  { name: "Menswear", tagline: "Shirts, tailoring & more", icon: Tag },
  { name: "Home", tagline: "Bedding, lighting & décor", icon: House },
  { name: "Beauty", tagline: "Skincare, fragrance & makeup", icon: Smile },
  {
    name: "Accessories",
    tagline: "Bags, hats & sunglasses",
    icon: ShoppingBag,
  },
  { name: "Sale", tagline: "Up to 50% off", icon: TicketPercent },
  { name: "Gift Cards", tagline: "The perfect present", icon: Gift },
];

const BRAND_ITEMS: readonly MegaItem[] = [
  { name: "Aether", tagline: "Performance essentials", icon: Sparkles },
  { name: "Northwind", tagline: "Outdoor & technical", icon: Cloud },
  { name: "Loomwell", tagline: "Everyday knitwear", icon: Zap },
  { name: "Verdant", tagline: "Sustainable basics", icon: Sun },
  { name: "Studio Mara", tagline: "Modern tailoring", icon: Star },
  { name: "Atelier Kos", tagline: "Limited ateliers", icon: Flame },
  { name: "Rue & Co", tagline: "City streetwear", icon: Globe },
  { name: "Halden", tagline: "Minimal staples", icon: Moon },
];

const CATEGORY_TILES = [
  "New Arrivals",
  "Womenswear",
  "Menswear",
  "Home & Living",
  "Beauty",
  "Accessories",
] as const;

const PLACEHOLDER_IMAGE =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%20preserveAspectRatio%3D%22xMidYMid%20slice%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28200%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

const Action = Schema.Literals(["search", "sign-in", "checkout"]);

const DEMO_TOASTS = {
  search: "Demo: product search would open here",
  "sign-in": "Demo: sign-in would open here",
  checkout: "Demo: checkout would open here",
} as const satisfies Record<typeof Action.Type, string>;

const ShellTopNavMessage = UiSchema.TaggedEnum({
  RequestedOpenNav: {},
  RequestedCloseNav: {},
  PressedNavLink: {},
  PressedAction: { action: Action },
});
const Message = ShellTopNavMessage;
type Message = typeof Message.Type;

const megaItems = (
  h: Html.H<Message>,
  items: readonly MegaItem[],
  panel: TopNavMegaMenuPanel,
) => {
  const links = items.map((item) =>
    TopNavMegaMenuItem(h, {
      panel,
      title: item.name,
      description: item.tagline,
      icon: Icon(h, { icon: item.icon, size: "md", color: "secondary" }),
      href: "#",
    }).on("click", Message.PressedNavLink()),
  );
  // The phone drawer is narrower than the panel's two columns.
  return panel.renderMode === "drawer-content"
    ? links
    : Stack(h, { xstyle: styles.megaItems }).children(
        Grid(h, { columns: 2, gap: 2 }).children(links),
      );
};

const megaFeatured = (
  h: Html.H<Message>,
  panel: TopNavMegaMenuPanel,
  card: {
    readonly title: string;
    readonly description: string;
    readonly imageAlt: string;
    readonly linkLabel: string;
    readonly linkHref: string;
  },
) =>
  Stack(h, {
    xstyle:
      panel.renderMode === "drawer-content" ? undefined : styles.megaFeatured,
  }).children(
    TopNavMegaMenuFeaturedCard(h, {
      ...card,
      image: PLACEHOLDER_IMAGE,
      panel,
      onLinkPress: Message.PressedNavLink(),
    }),
  );

const topNav = (h: Html.H<Message>, renderMode: TopNavRenderMode) => {
  const navId = h.id("shell-top-nav");
  return TopNav(h, {
    id: navId,
    renderMode,
    label: "Lumen storefront navigation",
    heading: TopNavHeading(h, {
      heading: "Lumen",
      logo: NavIcon(h, { icon: Icon(h, { icon: ShoppingBag, size: "sm" }) }),
      headingHref: "#",
    }),
    centerContent: [
      TopNavMegaMenu(h, {
        label: "Shop",
        anchor: navId,
        align: "center",
        renderMode,
        items: (panel) => megaItems(h, SHOP_ITEMS, panel),
        featured: (panel) =>
          megaFeatured(h, panel, {
            title: "The Autumn Edit",
            description: "Layering staples in warm, earthy tones.",
            imageAlt: "Autumn collection lookbook",
            linkLabel: "Shop the edit",
            linkHref: "#autumn-edit",
          }),
      }),
      TopNavMegaMenu(h, {
        label: "Brands",
        anchor: navId,
        align: "center",
        renderMode,
        items: (panel) => megaItems(h, BRAND_ITEMS, panel),
        featured: (panel) =>
          megaFeatured(h, panel, {
            title: "Meet Studio Mara",
            description: "Modern tailoring, made to last.",
            imageAlt: "Studio Mara lookbook",
            linkLabel: "Discover the label",
            linkHref: "#studio-mara",
          }),
      }),
      ...["Sale", "Service"].map((label) =>
        TopNavItem(h, { label, href: "#", renderMode }).on(
          "click",
          Message.PressedNavLink(),
        ),
      ),
    ],
    endContent: [
      Tooltip(h, {
        key: "search-tooltip",
        content: "Search",
        view: (tooltip) =>
          IconButton(h, {
            label: "Search products",
            variant: "ghost",
            icon: Icon(h, { icon: Search, size: "sm" }),
            tooltip: tooltip.trigger,
            onPress: Message.PressedAction({ action: "search" }),
          }),
      }),
      Button(h, {
        label: "Sign in",
        variant: "ghost",
        onPress: Message.PressedAction({ action: "sign-in" }),
      }),
      Button(h, {
        label: "Checkout",
        variant: "primary",
        icon: Icon(h, { icon: ShoppingCart, size: "sm" }),
        endContent: Badge(h, { label: 3 }),
        onPress: Message.PressedAction({ action: "checkout" }),
      }),
    ],
  });
};

const placeholder = (
  h: Html.H<Message>,
  width: number | string,
  height: number,
) => Card(h, { variant: "muted", padding: 0, width, height });

/**
 * Astryx's `shell-top-nav` template: a storefront's app shell, a top nav with
 * two mega menus, links and actions over a page of placeholder cards. On a
 * phone the menus and links move to a drawer. Each action shows a demo toast.
 */
export const ShellTopNav = Html.component({
  name: "ShellTopNav",
  model: Schema.Struct({ isNavOpen: Schema.Boolean }),
  message: ShellTopNavMessage,
}).make({
  init: () => ({ isNavOpen: false }),
  update: {
    RequestedOpenNav: ($) => $.evolve({ isNavOpen: true }),
    RequestedCloseNav: ($) => $.evolve({ isNavOpen: false }),
    PressedNavLink: ($) => $.evolve({ isNavOpen: false }),
    // Demo only: replace these toasts with the calls that perform the actions.
    PressedAction: ($, { action }) =>
      $.send(
        ToastProvider,
        showToast({ body: DEMO_TOASTS[action], uniqueID: action }),
      ),
  },
  view: (h, model) =>
    AppShell(h, {
      variant: "surface",
      contentPadding: 6,
      xstyle: styles.cappedToPreview,
      topNav: (renderMode) => topNav(h, renderMode),
      mobileNav: {
        props: { open: model.isNavOpen },
        onEmit: {
          RequestedOpen: () => Message.RequestedOpenNav(),
          RequestedClose: () => Message.RequestedCloseNav(),
        },
      },
      children: VStack(h, { gap: 10, xstyle: styles.contentMax }).children(
        placeholder(h, "100%", 360),
        [0, 1, 2].map(() =>
          VStack(h, { gap: 4 }).children(
            placeholder(h, 200, 24),
            Grid(h, {
              columns: { minWidth: 160, repeat: "fit" },
              gap: 4,
            }).children(
              CATEGORY_TILES.map(() =>
                VStack(h, { gap: 2 }).children(
                  placeholder(h, "100%", 120),
                  placeholder(h, "60%", 14),
                ),
              ),
            ),
          ),
        ),
      ),
    }),
});
