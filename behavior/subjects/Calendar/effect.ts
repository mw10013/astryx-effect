import * as DateTime from "effect/DateTime";

import { Calendar } from "#astryx-effect/Calendar.ts";
import type { DrawField } from "#behavior/effect.ts";

const at = (date: string) => DateTime.makeUnsafe(`${date}T00:00:00Z`);

export const draw: DrawField = (h, field) => {
  const day = typeof field.value === "string" ? field.value : undefined;
  return h.div.children(
    h.output.attr("data-behavior-day", "").children(day ?? ""),
    Calendar(h, {
      props: {
        value: day === undefined ? null : at(day),
        month: at("2026-12-01"),
        today: at("2026-12-01"),
      },
      onEmit: {
        Picked: ({ date }) => field.changed(DateTime.formatIsoDateUtc(date)),
        RequestedMonth: () => undefined,
      },
    }),
  );
};
