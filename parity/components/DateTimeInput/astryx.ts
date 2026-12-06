import { DateTimeInput } from "@astryxdesign/core/DateTimeInput";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import type { DateTimeInputSpec } from "./cases.ts";

const toAstryxDateTimeInputProps = ({
  error,
  status,
  ...spec
}: DateTimeInputSpec) => ({
  ...spec,
  presentation: "popover",
  status: error === undefined ? status : { type: "error", message: error },
  onChange: () => undefined,
});

export const renderers: Renderers = {
  DateTimeInput: (node) =>
    createElement(loose(DateTimeInput), toAstryxDateTimeInputProps(node.props)),
};
