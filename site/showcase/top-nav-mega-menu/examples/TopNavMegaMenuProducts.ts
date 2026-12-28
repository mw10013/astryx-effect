import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { TopNav } from "astryx-effect/TopNav.ts";
import { TopNavItem } from "astryx-effect/TopNavItem.ts";
import { TopNavMegaMenu } from "astryx-effect/TopNavMegaMenu.ts";
import { TopNavMegaMenuFeaturedCard } from "astryx-effect/TopNavMegaMenuFeaturedCard.ts";
import { TopNavMegaMenuItem } from "astryx-effect/TopNavMegaMenuItem.ts";
import type * as Html from "effect/ui/html/Html";
import {
  BookOpen as BookSvg,
  ChartColumn as ChartSvg,
  MessageCircle as MessageSvg,
  Shield as ShieldSvg,
} from "lucide-static";

const Book = svg(BookSvg);
const Chart = svg(ChartSvg);
const Message = svg(MessageSvg);
const Shield = svg(ShieldSvg);

const PRODUCTS = [
  {
    title: "Analytics",
    description: "Track and analyze user behavior",
    icon: Chart,
    href: "#analytics",
  },
  {
    title: "Messaging",
    description: "Real-time communication tools",
    icon: Message,
    href: "#messaging",
  },
  {
    title: "Security",
    description: "Audit logs and access rules",
    icon: Shield,
    href: "#security",
  },
];

const RESOURCES = [
  {
    title: "Guides",
    description: "Step-by-step setup",
    icon: Book,
    href: "#guides",
  },
  { title: "Changelog", href: "#changelog" },
];

export const TopNavMegaMenuProducts = <M>(h: Html.H<M>) => {
  // Each panel opens below this bar.
  const navId = h.id("mega-menu-nav");
  return TopNav(h, {
    id: navId,
    label: "Mega menu navigation",
    startContent: [
      TopNavMegaMenu(h, {
        label: "Products",
        anchor: navId,
        items: (panel) =>
          PRODUCTS.map(({ icon, ...item }) =>
            TopNavMegaMenuItem(h, { ...item, panel, icon: Icon(h, { icon }) }),
          ),
        featured: (panel) =>
          TopNavMegaMenuFeaturedCard(h, {
            panel,
            title: "What's new in v4.0",
            description: "AI-powered analytics and real-time collaboration.",
            linkLabel: "Read the announcement",
            linkHref: "#v4",
          }),
      }),
      TopNavMegaMenu(h, {
        label: "Resources",
        anchor: navId,
        items: (panel) =>
          RESOURCES.map(({ icon, ...item }) =>
            TopNavMegaMenuItem(h, {
              ...item,
              panel,
              icon: icon === undefined ? undefined : Icon(h, { icon }),
            }),
          ),
      }),
      TopNavItem(h, { label: "Pricing", href: "#pricing" }),
    ],
  });
};
