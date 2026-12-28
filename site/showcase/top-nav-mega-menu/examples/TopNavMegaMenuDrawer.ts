import { Card } from "astryx-effect/Card.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { TopNavMegaMenu } from "astryx-effect/TopNavMegaMenu.ts";
import { TopNavMegaMenuItem } from "astryx-effect/TopNavMegaMenuItem.ts";
import type * as Html from "effect/ui/html/Html";
import {
  ChartColumn as ChartSvg,
  MessageCircle as MessageSvg,
} from "lucide-static";

const Chart = svg(ChartSvg);
const Message = svg(MessageSvg);

export const TopNavMegaMenuDrawer = <M>(h: Html.H<M>) =>
  Card(h, { padding: 2, width: 280 }).children(
    TopNavMegaMenu(h, {
      label: "Products",
      // AppShell hands its topNav function this mode for the drawer.
      renderMode: "drawer-content",
      items: (panel) => [
        TopNavMegaMenuItem(h, {
          panel,
          title: "Analytics",
          description: "Track and analyze user behavior",
          icon: Icon(h, { icon: Chart }),
          href: "#analytics",
        }),
        TopNavMegaMenuItem(h, {
          panel,
          title: "Messaging",
          description: "Real-time communication tools",
          icon: Icon(h, { icon: Message }),
          href: "#messaging",
        }),
      ],
    }),
  );
