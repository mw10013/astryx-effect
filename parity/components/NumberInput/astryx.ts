import { NumberInput } from "@astryxdesign/core/NumberInput";
import { createElement, useState } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { loose } from "#parity/shared/astryx.ts";

const toAstryxNumberInputProps = ({
  props: { value, disabled, invalid, readOnly, format, min, max, step },
  error,
  status,
  ...look
}: NodeOf<"NumberInput">["props"]) => ({
  ...look,
  value,
  min,
  max,
  step: step === "any" ? undefined : step,
  isDisabled: disabled,
  isReadOnly: readOnly,
  // The kit's `format`, as Astryx shows a committed value.
  formatValue:
    format === undefined
      ? undefined
      : (number: number) =>
          new Intl.NumberFormat(
            undefined,
            format as Intl.NumberFormatOptions,
          ).format(number),
  status: invalid === true ? { type: "error", message: error } : status,
});

export const renderers: Renderers = {
  NumberInput: (node) =>
    createElement(loose(NumberInput), {
      ...toAstryxNumberInputProps(node.props),
      onChange: () => undefined,
    }),
};

/** The field with its value in state, as the gallery draws it. */
const LiveNumberInput = ({
  node,
}: {
  readonly node: NodeOf<"NumberInput">;
}) => {
  const [value, setValue] = useState(node.props.props.value);
  return createElement(loose(NumberInput), {
    ...toAstryxNumberInputProps(node.props),
    value,
    onChange: setValue,
  });
};

export const liveRenderers: Renderers = {
  NumberInput: (node) => createElement(LiveNumberInput, { node }),
};
