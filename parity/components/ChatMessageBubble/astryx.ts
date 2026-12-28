import { ChatMessageBubble } from "@astryxdesign/core/Chat";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ChatMessageBubble: ({ props: { metadata, ...props }, children }, render) =>
    createElement(
      loose(ChatMessageBubble),
      {
        ...props,
        metadata: metadata === undefined ? undefined : render(metadata),
      },
      ...children.map(render),
    ),
};
