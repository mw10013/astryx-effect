import { DateInput } from "#astryx-effect/DateInput.ts";
import type { Renderers } from "#parity/effect.ts";
import { TODAY } from "#parity/shared/cases.ts";
import { day, isWeekday, optionalDay } from "#parity/shared/effect.ts";

import type { DateInputSpec } from "./cases.ts";

const toPortDateInput = ({
  dateConstraints,
  value,
  min,
  max,
  isDisabled,
  error,
  astryxFormat: _,
  ...look
}: DateInputSpec) => ({
  ...look,
  error,
  dateConstraints: dateConstraints && [isWeekday],
  props: {
    value: optionalDay(value) ?? null,
    today: day(TODAY),
    min: optionalDay(min),
    max: optionalDay(max),
    disabled: isDisabled,
    invalid: error !== undefined,
  },
});

export const renderers: Renderers = {
  DateInput: (h, node) => DateInput(h, toPortDateInput(node.props)),
};
