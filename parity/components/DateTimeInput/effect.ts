import * as DateTime from "effect/DateTime";
import * as TimeField from "effect/ui/kit/TimeField";

import { DateTimeInput } from "#astryx-effect/DateTimeInput.ts";
import type { Renderers } from "#parity/effect.ts";
import { TODAY } from "#parity/shared/cases.ts";
import { isWeekday } from "#parity/shared/effect.ts";

import type { DateTimeInputSpec } from "./cases.ts";

const at = (iso: string) => DateTime.makeUnsafe(`${iso}Z`);
const optional = (iso: string | undefined) =>
  iso === undefined ? undefined : at(iso);

const toPortDateTimeInput = ({
  weekStartsOn,
  dateConstraints,
  value,
  min,
  max,
  isDisabled,
  hasSeconds,
  hourFormat,
  error,
  ...look
}: DateTimeInputSpec) => ({
  ...look,
  error,
  dateConstraints: dateConstraints && [isWeekday],
  props: {
    date: {
      firstDayOfWeek: weekStartsOn,
      value: optional(value) ?? null,
      today: at(`${TODAY}T00:00`),
      min: optional(min),
      max: optional(max),
    },
    time: {
      value:
        value === undefined
          ? null
          : TimeField.TimeOfDay.make(value.slice("yyyy-mm-ddT".length)),
      hourCycle:
        hourFormat === undefined
          ? undefined
          : hourFormat === "12h"
            ? ("h12" as const)
            : ("h23" as const),
      seconds: hasSeconds,
    },
    disabled: isDisabled,
    invalid: error !== undefined,
  },
});

export const renderers: Renderers = {
  DateTimeInput: (h, node) => DateTimeInput(h, toPortDateTimeInput(node.props)),
};
