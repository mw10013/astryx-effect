import { HoverCard } from "#astryx-effect/HoverCard.ts";
import type { DrawField } from "#behavior/effect.ts";

import { CARD } from "./subject.ts";

export const draw: DrawField = (h, field) =>
  HoverCard(h, {
    content: CARD,
    props: { open: field.isOpen },
    onEmit: {
      RequestedOpen: () => field.toggled(true),
      RequestedClose: () => field.toggled(false),
      Settled: () => undefined,
    },
    view: (hoverCard) =>
      hoverCard.trigger().attr("href", "/ada").children("Ada"),
  });
