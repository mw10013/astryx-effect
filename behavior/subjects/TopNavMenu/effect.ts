import { TopNavMenu } from "#astryx-effect/TopNavMenu.ts";
import type { DrawField } from "#behavior/effect.ts";

import { ITEMS } from "./subject.ts";

export const draw: DrawField = (h, field) =>
  TopNavMenu(h, {
    label: "Products",
    items: ITEMS,
    onEmit: {
      Picked: ({ title }) =>
        ITEMS.some((item) => item.title === title && "href" in item)
          ? undefined
          : field.did(title),
    },
  });
