import { DateTimeInput } from "@astryxdesign/core/DateTimeInput";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import type { DateTimeInputSpec } from "./cases.ts";

/** Astryx's constraint for a case's named one, on its local-midnight `Date`. */
const constraintsOf = (rule: "weekdays" | undefined) =>
  rule === undefined
    ? undefined
    : [(date: Date) => date.getDay() !== 0 && date.getDay() !== 6];

const toAstryxDateTimeInputProps = ({
  error,
  status,
  dateConstraints,
  ...spec
}: DateTimeInputSpec) => ({
  ...spec,
  dateConstraints: constraintsOf(dateConstraints),
  presentation: "popover",
  status: error === undefined ? status : { type: "error", message: error },
  onChange: () => undefined,
});

export const renderers: Renderers = {
  DateTimeInput: (node) =>
    createElement(loose(DateTimeInput), toAstryxDateTimeInputProps(node.props)),
};
