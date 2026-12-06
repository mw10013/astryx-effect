import * as TimeField from "effect/ui/kit/TimeField";

import { TimeInput } from "#astryx-effect/TimeInput.ts";
import type { Renderers } from "#parity/effect.ts";

import type { TimeInputSpec } from "./cases.ts";

const toPortTimeInput = ({
  value,
  isDisabled,
  hasSeconds,
  hourFormat,
  error,
  ...look
}: TimeInputSpec) => ({
  ...look,
  error,
  props: {
    value: value === undefined ? null : TimeField.TimeOfDay.make(value),
    hourCycle:
      hourFormat === undefined
        ? undefined
        : hourFormat === "12h"
          ? "h12"
          : "h23",
    seconds: hasSeconds,
    disabled: isDisabled,
    invalid: error !== undefined,
  } as const,
});

export const renderers: Renderers = {
  TimeInput: (h, node) => TimeInput(h, toPortTimeInput(node.props)),
};
