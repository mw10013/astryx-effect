import { Button } from "#astryx-effect/Button.ts";
import { HoverCard } from "#astryx-effect/HoverCard.ts";
import type { DrawField } from "#behavior/effect.ts";

import { CARD } from "./subject.ts";

export const draw: DrawField = (h, field) =>
  HoverCard(h, {
    content: h.div.children(
      h.p.children(CARD),
      Button(h, { label: "Follow", onPress: field.did("own:follow") }),
    ),
    props: { open: field.isOpen },
    onEmit: {
      RequestedOpen: () => field.toggled(true),
      RequestedClose: () => field.toggled(false),
      Settled: () => undefined,
    },
    view: (hoverCard) =>
      hoverCard.trigger().attr("href", "/ada").children("Ada"),
  });
