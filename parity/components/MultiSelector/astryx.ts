import { MultiSelector } from "@astryxdesign/core/MultiSelector";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

const toAstryxMultiSelectorProps = ({
  props,
  error,
  status,
  startIcon,
  ...look
}: NodeOf<"MultiSelector">["props"]) => ({
  ...look,
  startIcon:
    startIcon === undefined || typeof startIcon === "string"
      ? startIcon
      : glyphComponent(startIcon),
  value: props.value,
  isDisabled: props.disabled,
  isReadOnly: props.readOnly,
  status: props.invalid === true ? { type: "error", message: error } : status,
  onChange: () => undefined,
});

export const renderers: Renderers = {
  MultiSelector: (node) =>
    createElement(loose(MultiSelector), toAstryxMultiSelectorProps(node.props)),
};
