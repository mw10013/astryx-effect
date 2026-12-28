import { TextInput } from "@astryxdesign/core/TextInput";
import { createElement, useState } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import {
  glyphComponent,
  loose,
  toAstryxTextInputProps,
} from "#parity/shared/astryx.ts";

const toAstryxProps = ({ props }: NodeOf<"TextInput">) => ({
  ...toAstryxTextInputProps(props),
  startIcon:
    props.startIcon === undefined || typeof props.startIcon === "string"
      ? props.startIcon
      : glyphComponent(props.startIcon),
});

export const renderers: Renderers = {
  TextInput: (node) =>
    createElement(loose(TextInput), {
      ...toAstryxProps(node),
      onChange: () => undefined,
    }),
};

/** The field with its value in state, as the gallery draws it. */
const LiveTextInput = ({ node }: { readonly node: NodeOf<"TextInput"> }) => {
  const [value, setValue] = useState(node.props.props.value ?? "");
  return createElement(loose(TextInput), {
    ...toAstryxProps(node),
    value,
    onChange: setValue,
  });
};

export const liveRenderers: Renderers = {
  TextInput: (node) => createElement(LiveTextInput, { node }),
};
