import { DateRangeInput } from "@astryxdesign/core/DateRangeInput";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import type { DateRangeInputSpec } from "./cases.ts";

/** Astryx's constraint for a case's named one, on its local-midnight `Date`. */
const constraintsOf = (rule: "weekdays" | undefined) =>
  rule === undefined
    ? undefined
    : [(date: Date) => date.getDay() !== 0 && date.getDay() !== 6];

const toAstryxDateRangeInputProps = ({
  error,
  status,
  value,
  presets,
  dateConstraints,
  ...spec
}: DateRangeInputSpec) => ({
  ...spec,
  dateConstraints: constraintsOf(dateConstraints),
  value: value ?? null,
  presets: presets?.map(({ label, start, end }) => ({
    label,
    getRange: () => ({ start, end }),
  })),
  status: error === undefined ? status : { type: "error", message: error },
  onChange: () => undefined,
});

export const renderers: Renderers = {
  DateRangeInput: (node) =>
    createElement(
      loose(DateRangeInput),
      toAstryxDateRangeInputProps(node.props),
    ),
};
