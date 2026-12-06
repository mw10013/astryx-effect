import * as DateTime from "effect/DateTime";

import { DateInput } from "#astryx-effect/DateInput.ts";
import type { Renderers } from "#parity/effect.ts";

import { type DateInputSpec, TODAY } from "./cases.ts";

const day = (iso: string) => DateTime.makeUnsafe(`${iso}T00:00:00Z`);
const optional = (iso: string | undefined) =>
  iso === undefined ? undefined : day(iso);

const toPortDateInput = ({
  value,
  min,
  max,
  isDisabled,
  numberOfMonths,
  error,
  ...look
}: DateInputSpec) => ({
  ...look,
  error,
  props: {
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
