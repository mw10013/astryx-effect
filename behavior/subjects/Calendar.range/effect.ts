import * as DateTime from "effect/DateTime";

import { Calendar } from "#astryx-effect/Calendar.ts";
import type { DrawField } from "#behavior/effect.ts";

const at = (date: string) => DateTime.makeUnsafe(`${date}T00:00:00Z`);

export const draw: DrawField = (h, field) => {
  const [start, end] =
    typeof field.value === "string" ? [] : (field.value ?? []);
  return h.div.children(
    h.output
      .attr("data-behavior-range", "")
      .children([start, end].filter((day) => day !== undefined).join(" to ")),
    Calendar(h, {
      mode: "range",
      props: {
        value:
          start === undefined || end === undefined
            ? null
            : { start: at(start), end: at(end) },
        month: at("2026-12-01"),
        today: at("2026-12-01"),
      },
      onEmit: {
        Picked: (range) =>
          field.changed([
            DateTime.formatIsoDateUtc(range.start),
            DateTime.formatIsoDateUtc(range.end),
          ]),
        RequestedMonth: () => undefined,
      },
    }),
  );
};
