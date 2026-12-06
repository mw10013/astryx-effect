import * as DateTime from "effect/DateTime";

import { DateTimeInput } from "#astryx-effect/DateTimeInput.ts";
import type { Renderers } from "#parity/effect.ts";

import { type DateTimeInputSpec, TODAY } from "./cases.ts";

const at = (iso: string) => DateTime.makeUnsafe(`${iso}Z`);
const optional = (iso: string | undefined) =>
  iso === undefined ? undefined : at(iso);

const toPortDateTimeInput = ({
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
  props: {
    value: optional(value) ?? null,
    today: at(`${TODAY}T00:00`),
    min: optional(min),
    max: optional(max),
    hourCycle:
      hourFormat === undefined
        ? undefined
        : hourFormat === "12h"
          ? ("h12" as const)
          : ("h23" as const),
    seconds: hasSeconds,
    disabled: isDisabled,
    invalid: error !== undefined,
  },
});

export const renderers: Renderers = {
  DateTimeInput: (h, node) => DateTimeInput(h, toPortDateTimeInput(node.props)),
};
