import { Button } from "#astryx-effect/Button.ts";
import { Lightbox } from "#astryx-effect/Lightbox.ts";
import type { DrawField } from "#behavior/effect.ts";

import { MEDIA } from "./subject.ts";

export const draw: DrawField = (h, field) =>
  h.div.children(
    Button(h, { label: "View photos", onPress: field.toggled(true) }),
    h.output
      .attr("data-behavior-index", "")
      .children(typeof field.value === "string" ? field.value : ""),
    Lightbox(h, {
      key: "photos",
      media: MEDIA,
      index: Number(field.value),
      onIndexChange: (index) => field.changed(String(index)),
      props: { open: field.isOpen },
      onEmit: {
        RequestedOpen: () => field.toggled(true),
        RequestedClose: () => field.toggled(false),
        Settled: () => undefined,
      },
    }),
  );
