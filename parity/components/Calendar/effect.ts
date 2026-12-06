import * as DateTime from "effect/DateTime";

import { Calendar } from "#astryx-effect/Calendar.ts";
import type { Renderers } from "#parity/effect.ts";

import { type CalendarSpec, TODAY } from "./cases.ts";

const day = (iso: string) => DateTime.makeUnsafe(`${iso}T00:00:00Z`);
const optional = (iso: string | undefined) =>
  iso === undefined ? undefined : day(iso);

const isWeekday = (date: DateTime.Utc) => {
  const weekday = DateTime.getPartUtc(date, "weekDay");
  return weekday !== 0 && weekday !== 6;
};

const toPortCalendar = (spec: CalendarSpec) => {
  const grid = {
    month: day(spec.month),
    months: spec.numberOfMonths,
    today: day(TODAY),
    min: optional(spec.min),
    max: optional(spec.max),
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
        maxRangeSpan: spec.maxRangeSpan,
        minRangeSpan: spec.minRangeSpan,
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
