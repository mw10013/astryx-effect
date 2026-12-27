import { DateRangeInput } from "@astryxdesign/core/DateRangeInput";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { isWeekday, loose } from "#parity/shared/astryx.ts";

import type { DateRangeInputSpec } from "./cases.ts";

const toAstryxDateRangeInputProps = ({
  error,
  status,
  value,
  presets,
  dateConstraints,
  ...spec
}: DateRangeInputSpec) => ({
  ...spec,
  dateConstraints: dateConstraints && [isWeekday],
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
