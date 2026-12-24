import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { createElement, useState } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { loose } from "#parity/shared/astryx.ts";

// A string `labelIcon` is an icon name to Astryx; the case's is text, drawn
// in a span as the port draws it.
const toAstryxCheckboxInputProps = ({
  props,
  error,
  status,
  labelIcon,
  ...look
}: NodeOf<"CheckboxInput">["props"]) => ({
  ...look,
  labelIcon:
    labelIcon === undefined
      ? undefined
      : createElement("span", null, labelIcon),
  value:
    props.indeterminate === true ? "indeterminate" : props.checked === true,
  isDisabled: props.disabled,
  isReadOnly: props.readOnly,
  htmlName: props.name,
  status: props.invalid === true ? { type: "error", message: error } : status,
});

export const renderers: Renderers = {
  CheckboxInput: (node) =>
    createElement(loose(CheckboxInput), {
      ...toAstryxCheckboxInputProps(node.props),
      onChange: () => undefined,
    }),
};

/** The checkbox with its value in state, as the gallery draws it. */
const LiveCheckboxInput = ({
  node,
}: {
  readonly node: NodeOf<"CheckboxInput">;
}) => {
  const [value, setValue] = useState(
    toAstryxCheckboxInputProps(node.props).value,
  );
  return createElement(loose(CheckboxInput), {
    ...toAstryxCheckboxInputProps(node.props),
    value,
    onChange: setValue,
  });
};

export const liveRenderers: Renderers = {
  CheckboxInput: (node) => createElement(LiveCheckboxInput, { node }),
};
