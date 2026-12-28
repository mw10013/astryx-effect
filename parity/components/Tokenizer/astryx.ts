import { Button } from "@astryxdesign/core/Button";
import { InputGroup, InputGroupText } from "@astryxdesign/core/InputGroup";
import { Token } from "@astryxdesign/core/Token";
import { Tokenizer } from "@astryxdesign/core/Tokenizer";
import { createStaticSource } from "@astryxdesign/core/Typeahead";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

const toAstryxTokenizerProps = ({
  props,
  error,
  status,
  startIcon,
  hasBlueTokens,
  endButtons,
  ...look
}: NodeOf<"Tokenizer">["props"]) => {
  const picked = new Set(props.value);
  const item = ({ value, label }: { value: string; label: string }) => ({
    id: value,
    label,
  });
  return {
    ...look,
    endContent: endButtons?.map((label) =>
      createElement(loose(Button), {
        key: label,
        label,
        variant: "ghost",
        size: "sm",
      }),
    ),
    ...(hasBlueTokens === true && {
      renderToken: (
        { label }: { readonly label: string },
        onRemove: () => void,
      ) => createElement(loose(Token), { label, color: "blue", onRemove }),
    }),
    startIcon:
      startIcon === undefined || typeof startIcon === "string"
        ? startIcon
        : glyphComponent(startIcon),
    searchSource: createStaticSource(props.items.map(item)),
    value: props.items.filter(({ value }) => picked.has(value)).map(item),
    placeholder: props.placeholder,
    maxMenuItems: props.limit,
    isDisabled: props.disabled,
    debounceMs: 0,
    status: props.invalid === true ? { type: "error", message: error } : status,
    onChange: () => undefined,
  };
};

export const renderers: Renderers = {
  Tokenizer: (node) =>
    createElement(loose(Tokenizer), toAstryxTokenizerProps(node.props)),
  TokenizerInGroup: ({ props: { tokenizer, addon, ...group } }) =>
    createElement(
      loose(InputGroup),
      group,
      createElement(loose(InputGroupText), { key: "addon" }, addon),
      createElement(loose(Tokenizer), {
        key: "tokenizer",
        ...toAstryxTokenizerProps(tokenizer),
      }),
    ),
};
