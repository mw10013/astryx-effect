import { Selector } from "@astryxdesign/core/Selector";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { loose } from "#parity/shared/astryx.ts";

const toAstryxSelectorProps = ({
  props,
  error,
  status,
  ...look
}: NodeOf<"Selector">["props"]) => ({
  ...look,
  options: props.items,
  value: props.value ?? undefined,
  placeholder: props.placeholder,
  isDisabled: props.disabled,
  isReadOnly: props.readOnly,
  status: props.invalid === true ? { type: "error", message: error } : status,
  onChange: () => undefined,
});

export const renderers: Renderers = {
  Selector: (node) =>
    createElement(loose(Selector), toAstryxSelectorProps(node.props)),
};
