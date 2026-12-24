import { Button } from "#astryx-effect/Button.ts";
import { DropdownMenu } from "#astryx-effect/DropdownMenu.ts";
import type { DrawField } from "#behavior/effect.ts";

import { ITEMS } from "./subject.ts";

export const draw: DrawField = (h, field) =>
  DropdownMenu(h, {
    props: { open: field.isOpen, items: ITEMS, disabled: field.isDisabled },
    onEmit: {
      RequestedOpen: () => field.toggled(true),
      RequestedClose: () => field.toggled(false),
      Picked: ({ value }) =>
        field.did(ITEMS.find((item) => item.value === value)?.label ?? value),
      Highlighted: () => undefined,
      RequestedQuery: () => undefined,
      Settled: () => undefined,
    },
    renderTrigger: ({ trigger }) =>
      Button(h, {
        label: "model-001",
        element: trigger({ element: h.button }),
      }),
  });
