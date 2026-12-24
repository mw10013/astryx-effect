import * as DateTime from "effect/DateTime";

import { Calendar } from "#astryx-effect/Calendar.ts";
import type { DrawField } from "#behavior/effect.ts";

const at = (date: string) => DateTime.makeUnsafe(`${date}T00:00:00Z`);
const MONTH = at("2026-11-01");

export const draw: DrawField = (h, field) => {
  const day = typeof field.value === "string" ? field.value : undefined;
  return h.div.children(
    h.output.attr("data-behavior-day", "").children(day ?? ""),
    Calendar(h, {
      props: {
        value: day === undefined ? null : at(day),
        month: MONTH,
        today: at("2026-11-15"),
        disabled: field.isDisabled,
        readOnly: field.isReadOnly,
      },
      onEmit: {
        Picked: ({ date }) => field.changed(DateTime.formatIsoDateUtc(date)),
        RequestedMonth: ({ month }) =>
          field.did(
            DateTime.isGreaterThan(month, MONTH) ? "own:next" : "own:previous",
          ),
      },
    }),
  );
};
