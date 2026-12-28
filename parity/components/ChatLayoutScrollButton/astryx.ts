import { ChatLayoutScrollButton } from "@astryxdesign/core/Chat";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";

export const renderers: Renderers = {
  ChatLayoutScrollButton: ({ props: { label, ...props } }) =>
    createElement(ChatLayoutScrollButton, {
      ...props,
      ...(label !== undefined && { label }),
      onClick: () => undefined,
    }),
};
