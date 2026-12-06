import { DateInput } from "@astryxdesign/core/DateInput";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import type { DateInputSpec } from "./cases.ts";

const toAstryxDateInputProps = ({ error, status, ...spec }: DateInputSpec) => ({
  ...spec,
  presentation: "popover",
  status: error === undefined ? status : { type: "error", message: error },
  onChange: () => undefined,
});

export const renderers: Renderers = {
  DateInput: (node) =>
    createElement(loose(DateInput), toAstryxDateInputProps(node.props)),
};
