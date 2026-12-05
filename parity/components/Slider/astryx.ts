import { Slider } from "@astryxdesign/core/Slider";
import { createElement, useState } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { loose } from "#parity/shared/astryx.ts";

const toAstryxSliderProps = ({
  props: { value, disabled, invalid, minStepsBetweenValues, ...kit },
  error,
  status,
  ...look
}: NodeOf<"Slider">["props"]) => ({
  ...look,
  ...kit,
  value,
  minStepsBetweenThumbs: minStepsBetweenValues,
  isDisabled: disabled,
  status: invalid === true ? { type: "error", message: error } : status,
});

export const renderers: Renderers = {
  Slider: (node) =>
    createElement(loose(Slider), {
      ...toAstryxSliderProps(node.props),
      onChange: () => undefined,
    }),
};

/** The slider with its value in state, as the gallery draws it. */
const LiveSlider = ({ node }: { readonly node: NodeOf<"Slider"> }) => {
  const [value, setValue] = useState<unknown>(node.props.props.value);
  return createElement(loose(Slider), {
    ...toAstryxSliderProps(node.props),
    value,
    onChange: setValue,
  });
};

export const liveRenderers: Renderers = {
  Slider: (node) => createElement(LiveSlider, { node }),
};
