import { Calendar } from "#astryx-effect/Calendar.ts";
import type { Renderers } from "#parity/effect.ts";
import { TODAY } from "#parity/shared/cases.ts";
import { day, isWeekday, optionalDay } from "#parity/shared/effect.ts";

import type { CalendarSpec } from "./cases.ts";

const toPortCalendar = (spec: CalendarSpec) => {
  const grid = {
    month: day(spec.month),
    months: spec.numberOfMonths,
    today: day(TODAY),
    min: optionalDay(spec.min),
    max: optionalDay(spec.max),
    firstDayOfWeek: spec.weekStartsOn,
  };
  const look = {
    hasOutsideDays: spec.hasOutsideDays,
    hasWeekNumbers: spec.hasWeekNumbers,
    hasVariableRowCount: spec.hasVariableRowCount,
    dateConstraints: spec.isWeekdaysOnly === true ? [isWeekday] : undefined,
  };
  const { value } = spec;
  return spec.mode === "range"
    ? {
        ...look,
        mode: "range" as const,
        props: {
          ...grid,
          value:
            value === undefined || typeof value === "string"
              ? null
              : { start: day(value.start), end: day(value.end) },
        },
      }
    : {
        ...look,
        props: {
          ...grid,
          value: typeof value === "string" ? day(value) : null,
        },
      };
};

export const renderers: Renderers = {
  Calendar: (h, node) => Calendar(h, toPortCalendar(node.props)),
};
