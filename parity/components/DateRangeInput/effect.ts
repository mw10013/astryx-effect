import { DateRangeInput } from "#astryx-effect/DateRangeInput.ts";
import type { Renderers } from "#parity/effect.ts";
import { TODAY } from "#parity/shared/cases.ts";
import { day, isWeekday, optionalDay } from "#parity/shared/effect.ts";

import type { DateRangeInputSpec, RangeSpec } from "./cases.ts";

const range = ({ start, end }: RangeSpec) => ({
  start: day(start),
  end: day(end),
});

const toPortDateRangeInput = ({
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
  dateConstraints: dateConstraints && [isWeekday],
  presets: presets?.map((preset) => ({
    label: preset.label,
    getRange: () => range(preset),
  })),
  props: {
    value: value === undefined ? null : range(value),
    today: day(TODAY),
    min: optionalDay(min),
    max: optionalDay(max),
    months: numberOfMonths,
    disabled: isDisabled,
    invalid: error !== undefined,
  },
});

export const renderers: Renderers = {
  DateRangeInput: (h, node) =>
    DateRangeInput(h, toPortDateRangeInput(node.props)),
};
