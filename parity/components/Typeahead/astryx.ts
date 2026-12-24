import { createStaticSource, Typeahead } from "@astryxdesign/core/Typeahead";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

const toAstryxTypeaheadProps = ({
  props,
  error,
  status,
  startIcon,
  ...look
}: NodeOf<"Typeahead">["props"]) => {
  const items = props.items.map(({ value, label }) => ({ id: value, label }));
  return {
    ...look,
    startIcon: startIcon === undefined ? undefined : glyphComponent(startIcon),
    searchSource: createStaticSource(items),
    value: items.find((item) => item.id === props.value) ?? null,
    placeholder: props.placeholder,
    maxMenuItems: props.limit,
    isDisabled: props.disabled,
    debounceMs: 0,
    status: props.invalid === true ? { type: "error", message: error } : status,
    onChange: () => undefined,
  };
};

export const renderers: Renderers = {
  Typeahead: (node) =>
    createElement(loose(Typeahead), toAstryxTypeaheadProps(node.props)),
};
