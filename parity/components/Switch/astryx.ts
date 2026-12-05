import { Switch } from "@astryxdesign/core/Switch";
import { createElement, useState } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { loose } from "#parity/shared/astryx.ts";

const toAstryxSwitchProps = ({
  props,
  error,
  status,
  ...look
}: NodeOf<"Switch">["props"]) => ({
  ...look,
  value: props.checked,
  isDisabled: props.disabled,
  htmlName: props.name,
  status: props.invalid === true ? { type: "error", message: error } : status,
});

export const renderers: Renderers = {
  Switch: (node) =>
    createElement(loose(Switch), {
      ...toAstryxSwitchProps(node.props),
      onChange: () => undefined,
    }),
};

/** The switch with its value in state, as the gallery draws it. */
const LiveSwitch = ({ node }: { readonly node: NodeOf<"Switch"> }) => {
  const [value, setValue] = useState(node.props.props.checked);
  return createElement(loose(Switch), {
    ...toAstryxSwitchProps(node.props),
    value,
    onChange: setValue,
  });
};

export const liveRenderers: Renderers = {
  Switch: (node) => createElement(LiveSwitch, { node }),
};
