import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { createElement, useState } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { loose } from "#parity/shared/astryx.ts";

const toAstryxRadioListProps = ({
  props,
  error,
  status,
  ...look
}: NodeOf<"RadioList">["props"]) => ({
  ...look,
  value: props.value ?? "",
  isDisabled: props.disabled,
  htmlName: props.name,
  status: props.invalid === true ? { type: "error", message: error } : status,
});

const items = (node: NodeOf<"RadioList">) =>
  node.children.map(({ props: { disabled, readOnly: _, ...look } }) =>
    createElement(loose(RadioListItem), {
      ...look,
      key: look.value,
      isDisabled: disabled,
    }),
  );

export const renderers: Renderers = {
  RadioList: (node) =>
    createElement(
      loose(RadioList),
      { ...toAstryxRadioListProps(node.props), onChange: () => undefined },
      ...items(node),
    ),
};

/** The list with its value in state, as the gallery draws it. */
const LiveRadioList = ({ node }: { readonly node: NodeOf<"RadioList"> }) => {
  const [value, setValue] = useState(node.props.props.value ?? "");
  return createElement(
    loose(RadioList),
    { ...toAstryxRadioListProps(node.props), value, onChange: setValue },
    ...items(node),
  );
};

export const liveRenderers: Renderers = {
  RadioList: (node) => createElement(LiveRadioList, { node }),
};
