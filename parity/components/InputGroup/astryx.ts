import { Button } from "@astryxdesign/core/Button";
import { InputGroup, InputGroupText } from "@astryxdesign/core/InputGroup";
import { TextInput } from "@astryxdesign/core/TextInput";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import type { InputGroupMemberNode } from "./cases.ts";

const member = (node: InputGroupMemberNode, key: number) => {
  switch (node.kind) {
    case "text": {
      return createElement(loose(InputGroupText), { key }, node.text);
    }
    case "input": {
      return createElement(loose(TextInput), {
        key,
        label: node.label,
        value: node.value,
        placeholder: node.placeholder,
        onChange: () => undefined,
      });
    }
    case "button": {
      return createElement(loose(Button), {
        key,
        label: node.label,
        variant: node.variant,
      });
    }
  }
};

export const renderers: Renderers = {
  InputGroup: ({ props: { props, error, members, ...look } }) =>
    createElement(
      loose(InputGroup),
      {
        ...look,
        isDisabled: props.disabled,
        status:
          props.invalid === true
            ? { type: "error", message: error }
            : look.status,
      },
      ...members.map(member),
    ),
};
