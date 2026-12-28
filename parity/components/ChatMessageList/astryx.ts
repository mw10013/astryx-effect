import { ChatMessageList } from "@astryxdesign/core/Chat";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ChatMessageList: ({ props, children }, render) =>
    createElement(
      loose(ChatMessageList),
      { ...props, "aria-label": "Conversation" },
      ...children.map(render),
    ),
};
