import { ChatComposer } from "@astryxdesign/core/Chat";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ChatComposer: ({ props }) =>
    createElement(loose(ChatComposer), {
      ...props,
      value: props.value ?? "",
      onChange: () => undefined,
      onSubmit: () => undefined,
    }),
};
