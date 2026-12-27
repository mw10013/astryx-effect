import { DateInput } from "@astryxdesign/core/DateInput";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { isWeekday, loose } from "#parity/shared/astryx.ts";

import type { DateInputSpec } from "./cases.ts";

const numericDate = (value: string) =>
  `${value.slice(5, 7)}/${value.slice(8)}/${value.slice(0, 4)}`;

const toAstryxDateInputProps = ({
  error,
  status,
  dateConstraints,
  astryxFormat,
  ...spec
}: DateInputSpec) => ({
  ...spec,
  dateConstraints: dateConstraints && [isWeekday],
  format: astryxFormat === "numeric" ? numericDate : undefined,
  presentation: "popover",
  status: error === undefined ? status : { type: "error", message: error },
  onChange: () => undefined,
});

export const renderers: Renderers = {
  DateInput: (node) =>
    createElement(loose(DateInput), toAstryxDateInputProps(node.props)),
};
