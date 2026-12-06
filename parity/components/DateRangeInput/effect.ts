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

const toPortDateRangeInput = ({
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
  presets: presets?.map((preset) => ({
    label: preset.label,
    getRange: () => range(preset),
  })),
  props: {
    value: value === undefined ? null : range(value),
    today: day(TODAY),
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
