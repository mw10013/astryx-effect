import * as DateTime from "effect/DateTime";

import { DateRangeInput } from "#astryx-effect/DateRangeInput.ts";
import type { Renderers } from "#parity/effect.ts";

import { type DateRangeInputSpec, type RangeSpec, TODAY } from "./cases.ts";

const day = (iso: string) => DateTime.makeUnsafe(`${iso}T00:00:00Z`);
const optional = (iso: string | undefined) =>
  iso === undefined ? undefined : day(iso);
const range = ({ start, end }: RangeSpec) => ({
  start: day(start),
  end: day(end),
});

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

const toPortDateRangeInput = ({
  weekStartsOn,
  dateConstraints,
  value,
  min,
  max,
  isDisabled,
  numberOfMonths,
  presets,
  error,
  ...look
}: DateRangeInputSpec) => ({
  ...look,
  error,
  dateConstraints: constraintsOf(dateConstraints),
  presets: presets?.map((preset) => ({
    label: preset.label,
    getRange: () => range(preset),
  })),
  props: {
    value: value === undefined ? null : range(value),
    today: day(TODAY),
    firstDayOfWeek: weekStartsOn,
    min: optional(min),
    max: optional(max),
    months: numberOfMonths,
    disabled: isDisabled,
    invalid: error !== undefined,
  },
});

export const renderers: Renderers = {
  DateRangeInput: (h, node) =>
    DateRangeInput(h, toPortDateRangeInput(node.props)),
};
