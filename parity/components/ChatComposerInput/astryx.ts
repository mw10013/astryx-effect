import { Icon } from "@astryxdesign/core";
import {
  ChatComposerInput,
  type ChatComposerInputHandle,
} from "@astryxdesign/core/Chat";
import { createElement, useEffect, useRef } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { loose } from "#parity/shared/astryx.ts";

const Input = ({ props }: Pick<NodeOf<"ChatComposerInput">, "props">) => {
  const { value, token, ...look } = props;
  const handle = useRef<ChatComposerInputHandle>(null);
  useEffect(() => {
    if (token === undefined) return;
    const { icon, label, variant } = token;
    handle.current?.insertToken({
      value: token.value,
      label,
      ...(variant === undefined ? {} : { variant }),
      ...(icon === undefined
        ? {}
        : { icon: createElement(loose(Icon), { icon, size: "xsm" }) }),
    });
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
  }, [token]);
  return createElement(loose(ChatComposerInput), {
    ...look,
    handleRef: handle,
    ...(token === undefined
      ? { value: value ?? "", onChange: () => undefined }
      : {}),
  });
};

export const renderers: Renderers = {
  ChatComposerInput: ({ props }) => createElement(Input, { props }),
};
