import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { createElement, useState } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { loose } from "#parity/shared/astryx.ts";

const toAstryxSegmentedControlProps = ({
  props,
  ...look
}: NodeOf<"SegmentedControl">["props"]) => ({
  ...look,
  value: props.value,
  isDisabled: props.disabled,
});

const toAstryxSegmentedControlItemProps = ({
  disabled,
  readOnly: _,
  ...look
}: NodeOf<"SegmentedControlItem">["props"]) => ({
  ...look,
  isDisabled: disabled,
});

export const renderers: Renderers = {
  SegmentedControl: (node) =>
    createElement(
      loose(SegmentedControl),
      {
        ...toAstryxSegmentedControlProps(node.props),
        onChange: () => undefined,
      },
      ...node.children.map((item) =>
        createElement(
          loose(SegmentedControlItem),
          toAstryxSegmentedControlItemProps(item.props),
        ),
      ),
    ),
};

/** The control with its value in state, as the gallery draws it. */
const LiveSegmentedControl = ({
  node,
}: {
  readonly node: NodeOf<"SegmentedControl">;
}) => {
  const [value, setValue] = useState(node.props.props.value ?? "");
  return createElement(
    loose(SegmentedControl),
    { ...toAstryxSegmentedControlProps(node.props), value, onChange: setValue },
    ...node.children.map((item) =>
      createElement(loose(SegmentedControlItem), {
        ...toAstryxSegmentedControlItemProps(item.props),
        key: item.props.value,
      }),
    ),
  );
};

export const liveRenderers: Renderers = {
  SegmentedControl: (node) => createElement(LiveSegmentedControl, { node }),
};
