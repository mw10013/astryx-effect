import { TextArea } from "@astryxdesign/core/TextArea";
import { createElement, useState } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { loose, toAstryxTextInputProps } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  TextArea: (node) =>
    createElement(loose(TextArea), {
      ...toAstryxTextInputProps(node.props),
      onChange: () => undefined,
    }),
};

/** The field with its value in state, as the gallery draws it. */
const LiveTextArea = ({ node }: { readonly node: NodeOf<"TextArea"> }) => {
  const [value, setValue] = useState(node.props.props.value ?? "");
  return createElement(loose(TextArea), {
    ...toAstryxTextInputProps(node.props),
    value,
    onChange: setValue,
  });
};

export const liveRenderers: Renderers = {
  TextArea: (node) => createElement(LiveTextArea, { node }),
};
