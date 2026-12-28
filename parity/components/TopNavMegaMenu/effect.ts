import { Icon } from "#astryx-effect/Icon.ts";
import { TopNav } from "#astryx-effect/TopNav.ts";
import { TopNavMegaMenu } from "#astryx-effect/TopNavMegaMenu.ts";
import { TopNavMegaMenuFeaturedCard } from "#astryx-effect/TopNavMegaMenuFeaturedCard.ts";
import { TopNavMegaMenuItem } from "#astryx-effect/TopNavMegaMenuItem.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  TopNavMegaMenu: (h, { props: { place, label, items, featured } }) => {
    const anchor = h.id("mega-menu-bar");
    const menu = TopNavMegaMenu(h, {
      label,
      anchor,
      align: place === "center" ? "center" : "start",
      renderMode: place === "drawer" ? "drawer-content" : "default",
      items: (panel) =>
        items.map(({ icon, ...item }) =>
          TopNavMegaMenuItem(h, {
            ...item,
            panel,
            icon: icon === undefined ? undefined : Icon(h, { icon }),
          }),
        ),
      featured:
        featured === undefined
          ? undefined
          : (panel) => TopNavMegaMenuFeaturedCard(h, { ...featured, panel }),
    });
    return place === "drawer"
      ? h.div.children(menu)
      : TopNav(h, { id: anchor, [`${place}Content`]: menu });
  },
};
