import { TabList } from "#astryx-effect/TabList.ts";
import { TabMenu } from "#astryx-effect/TabMenu.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  TabMenu: (h, { props: { value, size, hasDivider, label, tabs, options } }) =>
    h.div
      .style({ display: "flex", alignItems: "stretch", gap: "2px" })
      .children(
        TabList(
          h,
          {
            size,
            hasDivider,
            props: { value },
            onEmit: { Selected: () => undefined },
          },
          tabs,
        ),
        TabMenu(h, {
          value,
          size,
          label,
          options,
          onEmit: { Selected: () => undefined },
        }),
      ),
};
