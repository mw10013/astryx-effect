import * as DateTime from "effect/DateTime";

import { DateInput } from "#astryx-effect/DateInput.ts";
import type { Renderers } from "#parity/effect.ts";

import { type DateInputSpec, TODAY } from "./cases.ts";

const day = (iso: string) => DateTime.makeUnsafe(`${iso}T00:00:00Z`);
const optional = (iso: string | undefined) =>
  iso === undefined ? undefined : day(iso);

/** The port's constraint for a case's named one. */
const constraintsOf = (rule: "weekdays" | undefined) =>
  rule === undefined
    ? undefined
    : [
        (date: DateTime.Utc) => {
          const weekDay = DateTime.getPartUtc(date, "weekDay");
          return weekDay !== 0 && weekDay !== 6;
        },
      ];

const toPortDateInput = ({
  weekStartsOn,
  dateConstraints,
  value,
  min,
  max,
  isDisabled,
  numberOfMonths,
  error,
  astryxFormat: _,
  ...look
}: DateInputSpec) => ({
  ...look,
  error,
  dateConstraints: constraintsOf(dateConstraints),
  props: {
    firstDayOfWeek: weekStartsOn,
    value: optional(value) ?? null,
    today: day(TODAY),
    min: optional(min),
    max: optional(max),
    months: numberOfMonths,
    disabled: isDisabled,
    invalid: error !== undefined,
  },
});

export const renderers: Renderers = {
  DateInput: (h, node) => DateInput(h, toPortDateInput(node.props)),
};
