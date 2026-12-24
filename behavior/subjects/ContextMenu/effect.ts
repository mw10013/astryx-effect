import { ContextMenu } from "#astryx-effect/ContextMenu.ts";
import type { DrawField } from "#behavior/effect.ts";

import { ITEMS } from "./subject.ts";

export const draw: DrawField = (h, field) =>
  ContextMenu(h, {
    label: "Folder actions",
    props: { open: field.isOpen, items: ITEMS },
    onEmit: {
      RequestedOpen: () => field.toggled(true),
      RequestedClose: () => field.toggled(false),
      Picked: ({ value }) =>
        field.did(ITEMS.find((item) => item.value === value)?.label ?? value),
      Highlighted: () => undefined,
      Settled: () => undefined,
    },
    children: h.button.attr("type", "button").children("model-001"),
  });
