import { TimeInput } from "@astryxdesign/core/TimeInput";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import type { TimeInputSpec } from "./cases.ts";

const toAstryxTimeInputProps = ({ error, status, ...spec }: TimeInputSpec) => ({
  ...spec,
  presentation: "text-input",
  status: error === undefined ? status : { type: "error", message: error },
  onChange: () => undefined,
});

export const renderers: Renderers = {
  TimeInput: (node) =>
    createElement(loose(TimeInput), toAstryxTimeInputProps(node.props)),
};
